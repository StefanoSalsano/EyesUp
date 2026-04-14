import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { useMe } from '@fe/app/hooks/useMe';
import { EyeScope, FormMode, ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import Form from '@fe/app/components/form/Form';
import { GeneralInfoSection } from '@fe/app/components/form/items/components/GeneralInfoSection';
import { generateId } from '@fe/app/helpers/uuid';
import { PlusIcon } from '@fe/app/icons';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { SortableValueCard } from './components/SortableValueCard';

type ValueType = 'text';

type ItemTextFormState = {
  itemLabel: string;
  eyeScope: EyeScope;
  isPersistent: boolean;
  isRequired: boolean;
  values: { id: string; label: string; type: ValueType }[];
};

interface ItemTextFormProps {
  mode: FormMode;
  itemId?: string;
  initialData?: ItemTreeNodeDto;
}

export function ItemTextForm({ mode, itemId, initialData }: ItemTextFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: user } = useMe();
  const templateVersionId = user?.build?.templateVersionId ?? 1;

  const ValueSchema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('validation:required')),
        type: z.literal('text'),
      }),
    [t],
  );

  const ItemTextSchema = useMemo(
    () =>
      z.object({
        itemLabel: z.string().min(1, t('validation:required')),
        eyeScope: z.enum(EyeScope),
        isPersistent: z.boolean().optional().default(false),
        isRequired: z.boolean().optional().default(false),
        values: z.array(ValueSchema).min(1, t('validation:addAlmostOneValue')),
      }),
    [t, ValueSchema],
  );

  type ValueFieldErrors = Partial<Record<'label', string>>;
  type FieldErrors = {
    itemLabel?: string;
    valuesRoot?: string;
    values?: ValueFieldErrors[];
  };

  const emptyState: ItemTextFormState = {
    itemLabel: '',
    eyeScope: EyeScope.double,
    isPersistent: false,
    isRequired: false,
    values: [{ id: generateId(), label: '', type: 'text' }],
  };

  function mapItemToState(item: ItemTreeNodeDto): ItemTextFormState {
    return {
      itemLabel: item?.label ?? '',
      eyeScope: (item?.eyeScope as EyeScope) ?? EyeScope.double,
      isPersistent: item?.isPersistent ?? false,
      isRequired: item?.isRequired ?? false,
      values:
        Array.isArray(item?.values) && item.values.length
          ? item.values
              .slice()
              .sort((a: ValueDefDto, b: ValueDefDto) => (a.seq ?? 0) - (b.seq ?? 0))
              .map((v: ValueDefDto) => ({
                id: generateId(),
                label: v.label ?? '',
                type: 'text' as const, // 🔒 fisso
              }))
          : [{ id: generateId(), label: '', type: 'text' }],
    };
  }

  const [form, setForm] = useState<ItemTextFormState>(() => {
    if (mode === 'edit' && initialData) return mapItemToState(initialData);
    return emptyState;
  });

  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setForm(mapItemToState(initialData));
      setErrors({});
    }
  }, [mode, initialData]);

  function setItemLabel(v: string) {
    setForm((p) => ({ ...p, itemLabel: v }));
  }

  function setEyeScope(v: EyeScope) {
    setForm((p) => ({ ...p, eyeScope: v }));
  }

  function setIsPersistent(v: boolean) {
    setForm((p) => ({ ...p, isPersistent: v }));
  }

  function setIsRequired(v: boolean) {
    setForm((p) => ({ ...p, isRequired: v }));
  }

  function addValue() {
    setForm((p) => ({
      ...p,
      values: [...p.values, { id: generateId(), label: '', type: 'text' }],
    }));
  }

  function removeValue(index: number) {
    setForm((p) => ({
      ...p,
      values: p.values.filter((_, i) => i !== index),
    }));
  }

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setForm((p) => {
        const oldIndex = p.values.findIndex((v) => v.id === active.id);
        const newIndex = p.values.findIndex((v) => v.id === over.id);

        return {
          ...p,
          values: arrayMove(p.values, oldIndex, newIndex),
        };
      });
    }
  }

  function updateValue(index: number, patch: Partial<ItemTextFormState['values'][number]>) {
    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => (i === index ? { ...v, ...patch, type: 'text' } : v)),
    }));
  }

  function validate(current: ItemTextFormState) {
    const res = ItemTextSchema.safeParse(current);
    if (res.success) {
      setErrors({});
      return { ok: true as const, data: res.data };
    }

    const nextErrors: FieldErrors = {};
    const perValue: ValueFieldErrors[] = [];

    for (const issue of res.error.issues) {
      if (issue.path[0] === 'itemLabel') {
        nextErrors.itemLabel = issue.message;
        continue;
      }

      if (issue.path[0] === 'values') {
        if (issue.path.length === 1) {
          nextErrors.valuesRoot = issue.message;
          continue;
        }

        const idx = issue.path[1];
        const key = issue.path[2];

        if (typeof idx === 'number' && key === 'label') {
          perValue[idx] = perValue[idx] ?? {};
          perValue[idx].label = issue.message;
        }
      }
    }

    if (perValue.length > 0) nextErrors.values = perValue;
    setErrors(nextErrors);
    return { ok: false as const };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const res = validate(form);
    if (!res.ok) return;

    const payload = {
      templateVersionId,
      type: 'text',
      label: res.data.itemLabel,
      eyeScope: res.data.eyeScope,
      isPersistent: res.data.isPersistent,
      isRequired: res.data.isRequired,
      values: res.data.values.map((v, seq) => ({
        seq,
        label: v.label,
        type: 'text',
      })),
    };

    try {
      if (mode === 'create') {
        await createNewItemApi(payload);
        notifyHelper.success(t('items:add.title'), t('items:add.success'));
      } else {
        if (!itemId) {
          notifyHelper.error(t('items:edit.title'), 'Missing itemId for edit');
          return;
        }
        const updated: ItemTreeNodeDto = await updateItemApi(itemId, payload);
        //aggiorno la cache
        queryClient.setQueryData(['itemDef', itemId], updated);
        notifyHelper.success(t('items:edit.title'), t('items:edit.success'));
      }

      // Invalida useMe → il backend può aver forkato il template e aggiornato templateVersionId
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      // Invalida tutto il tree (senza specificare la versione, così copre sia la vecchia che la nuova)
      await queryClient.invalidateQueries({ queryKey: ['itemDefsTree'] });

      if (mode === 'edit') {
        navigate(-1);
      } else {
        navigate('/items');
      }
    } catch (e: any) {
      console.error(e);
      let message = e instanceof Error ? e.message : 'Errore inatteso';

      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        message = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }

      notifyHelper.error(mode === 'edit' ? t('items:edit.title') : t('items:add.title'), message);
    }
  }

  return (
    <Form onSubmit={onSubmit} className="space-y-8 bg-white dark:bg-transparent">
      {/* --- SEZIONE INFORMAZIONI GENERALI --- */}
      <GeneralInfoSection
        itemLabel={form.itemLabel}
        eyeScope={form.eyeScope}
        isPersistent={form.isPersistent}
        isRequired={form.isRequired}
        setItemLabel={setItemLabel}
        setEyeScope={setEyeScope}
        setIsPersistent={setIsPersistent}
        setIsRequired={setIsRequired}
        error={errors.itemLabel}
      />

      {/* --- SEZIONE DEFINIZIONI VALORI --- */}
      <div className="space-y-6 p-5 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold tracking-widest text-gray-400 uppercase">
            <span className="bg-brand-500 h-1 w-4 rounded-full"></span>
            {t('forms:items.common.valueDefinitions')}
          </h3>
        </div>

        {errors.valuesRoot && <p className="text-sm text-red-600">{errors.valuesRoot}</p>}

        <div className="space-y-3">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={form.values.map((v) => v.id)} strategy={verticalListSortingStrategy}>
              {form.values.map((v, index) => {
                const ve = errors.values?.[index];
                return (
                  <SortableValueCard
                    key={v.id}
                    id={v.id}
                    index={index}
                    value={v}
                    error={ve}
                    removeValue={removeValue}
                    updateValue={updateValue}
                    disabledRemove={form.values.length === 1}
                    placeholderLabel={t('forms:items.text.placeholderValue')}
                  />
                );
              })}
            </SortableContext>
          </DndContext>

          <div className="flex flex-wrap items-center justify-center gap-3 py-4">
            <button
              type="button"
              onClick={addValue}
              className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
            >
              <PlusIcon className="h-5 w-5 shrink-0" />
              {t('addValue')}
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t p-5 lg:p-6">
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            setForm(mode === 'edit' && initialData ? mapItemToState(initialData) : emptyState);
            setErrors({});
          }}
        >
          {t('reset')}
        </Button>

        <Button
          variant="primary"
          type="submit"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
        >
          {mode === 'create' ? t('forms:items.buttons.add') : t('forms:items.buttons.edit')}
        </Button>
      </div>
    </Form>
  );
}
