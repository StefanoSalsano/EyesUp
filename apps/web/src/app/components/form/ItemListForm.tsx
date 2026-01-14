import React, { useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { createNewItemApi } from '@fe/app/api/items.api';
import { EyeScope, FormMode } from '@eyesup/contracts';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';

interface ItemListFormProps {
  mode: FormMode;
}

export function ItemListForm( { mode = 'create' }: ItemListFormProps ) {
  const [form, setForm] = useState<ItemListCreateForm>({
    itemLabel: '',
    eyeScope: EyeScope.double,
    values: [{ label: '', type: 'checkbutton' }],
  });
  const { t } = useTranslation();
  const navigate = useNavigate();

  const ValueTypeEnum = z.enum(['checkbutton', 'checkbutton_year', 'note']);

  const ValueSchema = z.object({
    label: z.string().min(1, t('validation:required')),
    type: ValueTypeEnum,
  });

  const ItemListCreateSchema = z.object({
    itemLabel: z.string().min(1, t('validation:required')),
    eyeScope: z.string(),
    values: z.array(ValueSchema).min(1, t('validation:addAlmostOneValue')),
  });

  type ItemListCreateForm = z.infer<typeof ItemListCreateSchema>;
  type ValueFieldErrors = Partial<Record<'label' | 'type', string>>;

  type FieldErrors = {
    itemLabel?: string;
    valuesRoot?: string;
    values?: ValueFieldErrors[];
  };

  const [errors, setErrors] = useState<FieldErrors>({});

  function setItemLabel(v: string) {
    setForm((p) => ({ ...p, itemLabel: v }));
  }

  function setEyeScope(v: string) {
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

  function updateValue(index: number, patch: Partial<ItemListCreateForm['values'][number]>) {
    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => (i === index ? { ...v, ...patch } : v)),
    }));
  }

  function validate(current: ItemListCreateForm) {
    const res = ItemListCreateSchema.safeParse(current);
    if (res.success) {
      setErrors({});
      return { ok: true as const, data: res.data };
    }

    const nextErrors: FieldErrors = {};
    const perValue: ValueFieldErrors[] = [];

    for (const issue of res.error.issues) {
      // itemLabel
      if (issue.path[0] === 'itemLabel') {
        nextErrors.itemLabel = issue.message;
        continue;
      }

      // values errors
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
      } else if (mode === 'edit') {
        // TO DO
        // await updatePatientApi(payload, formKey);
        // await queryClient.invalidateQueries({ queryKey: ['patient', formKey] });
        // notifyHelper.success(t('patients:edit.title'), t('patients:edit.success'));
      }
      await queryClient.invalidateQueries({
        queryKey: ['itemDefsTree', payload.templateVersionId, 'ACTIVE', ''],
      });
      navigate('/items');
    } catch (e: unknown) {
      console.error(e);

      const message = e instanceof Error ? e.message : 'Errore inatteso';

      notifyHelper.error(t('items:add.title'), message);
    }

  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 bg-white">
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label className="block text-sm font-medium">{t('label')}</Label>
          <input
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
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
              {
                value: EyeScope.double,
                label: t('forms:items.list.separateEyes'),
              },
              {
                value: EyeScope.single,
                label: t('forms:items.list.bothEyes'),
              },
            ]}
            defaultValue={EyeScope.double}
            placeholder={t('select')}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            onChange={(e) => setEyeScope(e)}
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
                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Label className="block text-sm font-medium">{t('label')}</Label>
                    <input
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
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
                        {
                          value: 'checkbutton',
                          label: 'checkbutton',
                        },
                        {
                          value: 'checkbutton_year',
                          label: 'checkbutton_year',
                        },
                        {
                          value: 'note',
                          label: 'note',
                        },
                      ]}
                      defaultValue={'checkbutton'}
                      placeholder={t('select')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      onChange={(e) =>
                        updateValue(index, {
                          type: e as ItemListCreateForm['values'][number]['type'],
                        })
                      }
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
          variant={'outline'}
          type="button"
          onClick={() => {
            setForm({ itemLabel: '', eyeScope: EyeScope.double, values: [{ label: '', type: 'checkbutton' }] });
            setErrors({});
          }}
        >
          {t('reset')}
        </Button>

        <Button
          variant={'primary'}
          type="submit"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
        >
          {t('add')}
        </Button>
      </div>
    </form>
  );
}
