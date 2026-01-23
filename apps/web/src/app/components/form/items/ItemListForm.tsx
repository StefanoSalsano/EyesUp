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
    <form onSubmit={onSubmit} className="space-y-4 bg-white">
      <div className="grid gap-8 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label className="block text-sm font-medium">{t('label')}</Label>
          <input
            className="w-full rounded-lg border border-gray-300 px-3 py-2 h-11"
            value={form.itemLabel}
            onChange={(e) => setItemLabel(e.target.value)}
            placeholder={t('forms:items.list.placeholderItem')}
          />
          {errors.itemLabel && <p className="text-sm text-red-600">{errors.itemLabel}</p>}
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('eyeScope')}</Label>
          <Select
            options={[
              { value: EyeScope.double, label: t('forms:items.common.separateEyes') },
              { value: EyeScope.single, label: t('forms:items.common.bothEyes') },
            ]}
            // ✅ controllato dallo state
            defaultValue={form.eyeScope}
            placeholder={t('select')}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            onChange={(e) => setEyeScope(e as EyeScope)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{t('values')}</h3>
          <button
            type="button"
            onClick={addValue}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            {t('addValue')}
          </button>
        </div>

        {errors.valuesRoot && <p className="text-sm text-red-600">{errors.valuesRoot}</p>}

        <div className="space-y-3">
          {form.values.map((v, index) => {
            const ve = errors.values?.[index];
            return (
              <div key={index} className="rounded-lg border border-gray-200 p-3">
                <div className="grid gap-8 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Label className="block text-sm font-medium">{t('label')}</Label>
                    <input
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 h-11"
                      value={v.label}
                      onChange={(e) => updateValue(index, { label: e.target.value })}
                      placeholder={t('forms:items.list.placeholderValue')}
                    />
                    {ve?.label && <p className="text-sm text-red-600">{ve.label}</p>}
                  </div>

                  <div>
                    <Label className="block text-sm font-medium">{t('type')}</Label>
                    <Select
                      options={[
                        { value: 'checkbutton', label: 'checkbutton' },
                        { value: 'checkbutton_year', label: 'checkbutton_year' },
                        { value: 'note', label: 'note' },
                      ]}
                      // ✅ controllato dallo state
                      defaultValue={v.type}
                      placeholder={t('select')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      onChange={(e) => updateValue(index, { type: e as ValueType })}
                    />
                    {ve?.type && <p className="text-sm text-red-600">{ve.type}</p>}
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeValue(index)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                    disabled={form.values.length === 1}
                  >
                    {t('remove')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2">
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
    </form>
  );
}
