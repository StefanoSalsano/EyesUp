import React, { useState } from 'react';
import { z } from 'zod';

const ValueTypeEnum = z.enum(['checkbutton', 'checkbutton_year', 'note']);

const ValueSchema = z.object({
  label: z.string().min(1, 'Label value obbligatoria'),
  type: ValueTypeEnum,
});

const ItemListCreateSchema = z.object({
  itemLabel: z.string().min(1, 'Label lista obbligatoria'),
  values: z.array(ValueSchema).min(1, 'Inserisci almeno un value'),
});

type ItemListCreateForm = z.infer<typeof ItemListCreateSchema>;
type ValueFieldErrors = Partial<Record<'label' | 'type', string>>;

type FieldErrors = {
  itemLabel?: string;
  valuesRoot?: string; // errore "globale" su values (es. min(1))
  values?: ValueFieldErrors[]; // errori per indice
};

export function ItemListForm() {
  const [form, setForm] = useState<ItemListCreateForm>({
    itemLabel: '',
    values: [{ label: '', type: 'checkbutton' }],
  });

  const [errors, setErrors] = useState<FieldErrors>({});

  function setItemLabel(v: string) {
    setForm((p) => ({ ...p, itemLabel: v }));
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
        // errore globale sull'array (es. min(1))
        if (issue.path.length === 1) {
          nextErrors.valuesRoot = issue.message;
          continue;
        }

        // errore su values[index].(label|type)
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

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const res = validate(form);
    if (!res.ok) return;

    const payload = {
      type: 'list' as const,
      label: res.data.itemLabel,
      values: res.data.values.map((v, seq) => ({
        seq,
        label: v.label,
        type: v.type,
      })),
    };

    console.log('PAYLOAD:', payload);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-4">
      <div className="space-y-1">
        <label className="block text-sm font-medium">Label lista</label>
        <input
          className="w-full rounded-lg border border-gray-300 px-3 py-2"
          value={form.itemLabel}
          onChange={(e) => setItemLabel(e.target.value)}
          placeholder="Es. Anamnesi"
        />
        {errors.itemLabel && <p className="text-sm text-red-600">{errors.itemLabel}</p>}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Values</h3>
          <button
            type="button"
            onClick={addValue}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
          >
            + Aggiungi value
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
                    <label className="block text-sm font-medium">Label value</label>
                    <input
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      value={v.label}
                      onChange={(e) => updateValue(index, { label: e.target.value })}
                      placeholder="Es. Fumatore"
                    />
                    {ve?.label && <p className="text-sm text-red-600">{ve.label}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium">Tipo</label>
                    <select
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      value={v.type}
                      onChange={(e) =>
                        updateValue(index, {
                          type: e.target.value as ItemListCreateForm['values'][number]['type'],
                        })
                      }
                    >
                      <option value="checkbutton">checkbutton</option>
                      <option value="checkbutton_year">checkbutton_year</option>
                      <option value="note">note</option>
                    </select>
                    {ve?.type && <p className="text-sm text-red-600">{ve.type}</p>}
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeValue(index)}
                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                    disabled={form.values.length === 1}
                    title={form.values.length === 1 ? 'Devi avere almeno 1 value' : 'Rimuovi'}
                  >
                    Rimuovi
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => {
            setForm({ itemLabel: '', values: [{ label: '', type: 'checkbutton' }] });
            setErrors({});
          }}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
        >
          Reset
        </button>

        <button
          type="submit"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm disabled:opacity-50"
        >
          Crea
        </button>
      </div>
    </form>
  );
}
