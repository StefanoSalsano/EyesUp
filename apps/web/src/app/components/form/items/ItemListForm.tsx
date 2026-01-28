import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { EyeScope, FormMode, ItemTreeNodeDto, ItemTreeResponseDto, ValueDefDto } from '@eyesup/contracts';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import Form from '@fe/app/components/form/Form';
import { GeneralInfoSection } from '@fe/app/components/form/items/GeneralInfoSection';
import { PlusIcon, TrashBinIcon } from '@fe/app/icons';

type ValueType = 'checkbutton' | 'checkbutton_year' | 'note';

type ItemListFormState = {
  itemLabel: string;
  eyeScope: EyeScope;
  values: { label: string; type: ValueType }[];
};

interface ItemListFormProps {
  mode: FormMode;
  itemId?: string;
  initialData?: ItemTreeNodeDto;
}

export function ItemListForm({ mode, itemId, initialData }: ItemListFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const ValueTypeEnum = useMemo(() => z.enum(['checkbutton', 'checkbutton_year', 'note']), []);

  const ValueSchema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('validation:required')),
        type: ValueTypeEnum,
      }),
    [t, ValueTypeEnum],
  );

  const ItemListSchema = useMemo(
    () =>
      z.object({
        itemLabel: z.string().min(1, t('validation:required')),
        eyeScope: z.enum(EyeScope),
        values: z.array(ValueSchema).min(1, t('validation:addAlmostOneValue')),
      }),
    [t, ValueSchema],
  );

  type ValueFieldErrors = Partial<Record<'label' | 'type', string>>;
  type FieldErrors = {
    itemLabel?: string;
    valuesRoot?: string;
    values?: ValueFieldErrors[];
  };

  const emptyState: ItemListFormState = {
    itemLabel: '',
    eyeScope: EyeScope.double,
    values: [{ label: '', type: 'checkbutton' }],
  };

  // ✅ mappa initialData -> form state (edit)
  function mapItemToState(item: ItemTreeNodeDto): ItemListFormState {
    return {
      itemLabel: item?.label ?? '',
      eyeScope: (item?.eyeScope as EyeScope) ?? EyeScope.double,
      values:
        Array.isArray(item?.values) && item.values.length
          ? item.values
            .slice()
            .sort((a: ValueDefDto, b: ValueDefDto) => (a.seq ?? 0) - (b.seq ?? 0))
            .map((v: ValueDefDto) => ({
              label: v.label ?? '',
              type: (v.type as ValueType) ?? 'checkbutton',
            }))
          : [{ label: '', type: 'checkbutton' }],
    };
  }

  const [form, setForm] = useState<ItemListFormState>(() => {
    if (mode === 'edit' && initialData) return mapItemToState(initialData);
    return emptyState;
  });

  const [errors, setErrors] = useState<FieldErrors>({});

  // ✅ se initialData arriva dopo (o cambia), aggiorna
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

  function addValue() {
    setForm((p) => ({
      ...p,
      values: [...p.values, { label: '', type: 'checkbutton' }],
    }));
  }

  function removeValue(index: number) {
    setForm((p) => ({
      ...p,
      values: p.values.filter((_, i) => i !== index),
    }));
  }

  function updateValue(index: number, patch: Partial<ItemListFormState['values'][number]>) {
    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }));
  }

  function validate(current: ItemListFormState) {
    const res = ItemListSchema.safeParse(current);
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

        if (typeof idx === 'number' && (key === 'label' || key === 'type')) {
          perValue[idx] = perValue[idx] ?? {};
          perValue[idx][key] = issue.message;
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
      templateVersionId: 1,
      type: 'list',
      label: res.data.itemLabel,
      eyeScope: res.data.eyeScope,
      values: res.data.values.map((v, seq) => ({
        seq,
        label: v.label,
        type: v.type,
      })),
    };

    try {
      if (mode === 'create') {
        await createNewItemApi(payload);
        notifyHelper.success(t('items:add.title'), t('items:add.success'));
      } else {
        if (!itemId) throw new Error('Missing itemId for edit');
        const updated: ItemTreeResponseDto = await updateItemApi(itemId, payload);
        //aggiorno la cache
        queryClient.setQueryData(['itemDef', itemId], updated);
        notifyHelper.success(t('items:edit.title'), t('items:edit.success'));
      }

      await queryClient.invalidateQueries({
        queryKey: ['itemDefsTree', payload.templateVersionId, 'ACTIVE', ''],
      });

      if (mode === 'edit' && itemId) {
        await queryClient.invalidateQueries({ queryKey: ['itemDef', itemId] });
      }

      navigate('/items');
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : 'Errore inatteso';
      notifyHelper.error(mode === 'edit' ? t('items:edit.title') : t('items:add.title'), message);
    }
  }

  return (
    <Form onSubmit={onSubmit} className="space-y-8 bg-white dark:bg-transparent">
      {/* --- SEZIONE INFORMAZIONI GENERALI --- */}
      <GeneralInfoSection
        itemLabel={form.itemLabel}
        eyeScope={form.eyeScope}
        setItemLabel={setItemLabel}
        setEyeScope={setEyeScope}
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
          {form.values.map((v, index) => {
            const ve = errors.values?.[index];
            return (
              <div
                key={index}
                className="relative rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-white/5"
              >
                <div className="bg-brand-200 rounded-t-2xl border-b border-gray-200 p-5 pb-0 dark:border-gray-800">
                  <div className="flex items-center justify-between pb-3">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {t('forms:items.common.valueIndex', { index: index + 1 })}
                    </h4>
                    <button
                      type="button"
                      onClick={() => removeValue(index)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-black bg-gray-50 text-black transition-colors enabled:hover:border-red-100 enabled:hover:bg-red-50 enabled:hover:text-red-500 disabled:opacity-30 dark:border-gray-700 enabled:dark:hover:bg-red-500/10"
                      disabled={form.values.length === 1}
                      title={t('remove')}
                    >
                      <TrashBinIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
                <div className="p-5">
                  <div className="grid gap-6 md:grid-cols-12">
                    <div className="md:col-span-8 lg:col-span-9">
                      <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                        {t('label')}
                      </Label>
                      <input
                        className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                        value={v.label}
                        onChange={(e) => updateValue(index, { label: e.target.value })}
                        placeholder={t('forms:items.list.placeholderValue')}
                      />
                      {ve?.label && <p className="text-sm text-red-600">{ve.label}</p>}
                    </div>

                    <div className="md:col-span-4 lg:col-span-3">
                      <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                        {t('type')}
                      </Label>
                      <Select
                        options={[
                          { value: 'checkbutton', label: 'checkbutton' },
                          { value: 'checkbutton_year', label: 'checkbutton_year' },
                          { value: 'note', label: 'note' },
                        ]}
                        defaultValue={v.type}
                        placeholder={t('select')}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2"
                        onChange={(e) => updateValue(index, { type: e as ValueType })}
                      />
                      {ve?.type && <p className="text-sm text-red-600">{ve.type}</p>}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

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
