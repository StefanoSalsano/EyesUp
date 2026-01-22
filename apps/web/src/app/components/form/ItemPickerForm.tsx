import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { EyeScope, FormMode, ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';
import Form from '@fe/app/components/form/Form';

type ValueType = 'picker_simple' | 'picker_advanced' | 'note';
type ExtraType = 'string' | 'number';

type PickerExtra = { key: 'extra1' | 'extra2'; label: string; type: ExtraType };

type PickerRow = {
  key: string; // es "0.0"
  cols: string[]; // max 4
  extras?: {
    extra1?: string | number;
    extra2?: string | number;
  };
};

type PickerConfig = {
  min: number;
  max: number;
  interval: number;
  columns: string[]; // 1..4
  extras: PickerExtra[]; // 0..2
  rows: PickerRow[];
};

type PickerAdvancedValueState = {
  label: string;
  type: 'picker_advanced';
  config: PickerConfig;
};

type PickerSimpleValueState = {
  label: string;
  type: 'picker_simple';
  min: number;
  max: number;
  interval: number;
};

type NoteValueState = {
  label: string;
  type: 'note';
};

type ItemPickerFormState = {
  itemLabel: string;
  eyeScope: EyeScope;
  values: Array<PickerAdvancedValueState | PickerSimpleValueState | NoteValueState>;
};

interface ItemPickerFormProps {
  mode: FormMode;
  itemId?: string;
  initialData?: ItemTreeNodeDto;
}

/** ---- helpers ---- */
function decimalPlaces(n: number) {
  const s = String(n);
  const i = s.indexOf('.');
  return i === -1 ? 0 : s.length - i - 1;
}

function buildKeys(min: number, max: number, interval: number) {
  const d = decimalPlaces(interval);
  const keys: string[] = [];
  const steps = Math.round((max - min) / interval);
  for (let i = 0; i <= steps; i++) {
    const v = min + interval * i;
    keys.push(v.toFixed(d));
  }
  return keys;
}

function normalizeNumber(v: unknown) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') {
    const x = Number(v.replace(',', '.'));
    return Number.isFinite(x) ? x : 0;
  }
  return 0;
}

function emptyPickerConfig(): PickerConfig {
  return {
    min: 0,
    max: 1,
    interval: 0.1,
    columns: ['Label colonna 1'],
    extras: [],
    rows: buildKeys(0, 1, 0.1).map((k) => ({
      key: k,
      cols: [k],
      extras: {},
    })),
  };
}

function createPickerLabel(s: string[]): string {
  let label = '';
  for (let i = 0; i < s.length; i++) {
    label += s[i] + (i !== s.length - 1 ? '|' : '');
  }
  return label;
}

/** BCVA PER LONTANO extras mapping */
const BCVA_ITEM_LABEL = 'BCVA PER LONTANO';
function isBcvaItemLabel(itemLabel: string) {
  return (itemLabel ?? '').trim().toUpperCase().includes(BCVA_ITEM_LABEL);
}

function bcvaExtras(): PickerExtra[] {
  return [
    { key: 'extra1', label: 'Grado di disabilità visiva', type: 'string' },
    { key: 'extra2', label: 'Score', type: 'number' },
  ];
}

function bcvaGradeAndScore(key: string): { grade: string; score: number } {
  const v = normalizeNumber(key);

  if (v >= 1.3 && v <= 1.5) return { grade: "CECITA'", score: 4 };
  if (v >= 1.1 && v <= 1.2) return { grade: 'SEVERA', score: 3 };
  if (v >= 0.6 && v <= 1.0) return { grade: 'MODERATA', score: 2 };
  if (v >= 0.4 && v <= 0.5) return { grade: 'LIEVE', score: 1 };
  if (v <= 0.3) return { grade: 'ASSENTE', score: 0 };

  return { grade: '', score: 0 };
}

function applyBcvaToConfig(cfg: PickerConfig): PickerConfig {
  const ex = bcvaExtras();
  const rows = cfg.rows.map((r) => {
    const { grade, score } = bcvaGradeAndScore(r.key);
    return {
      ...r,
      extras: {
        ...(r.extras ?? {}),
        extra1: grade,
        extra2: score,
      },
    };
  });
  return { ...cfg, extras: ex, rows };
}

/** draft per input numerici (per modificare liberamente) */
type PickerNumberDraft = { min: string; max: string; interval: string };
function getDraft(
  index: number,
  cfg: { min: number; max: number; interval: number },
  drafts: Record<number, PickerNumberDraft>,
) {
  return (
    drafts[index] ?? {
      min: String(cfg.min),
      max: String(cfg.max),
      interval: String(cfg.interval),
    }
  );
}

/** error keys */
type ConfigErrorKey = 'min' | 'max' | 'interval' | 'columns' | 'extras';
const CONFIG_KEYS: ConfigErrorKey[] = ['min', 'max', 'interval', 'columns', 'extras'];
function isConfigErrorKey(x: unknown): x is ConfigErrorKey {
  return typeof x === 'string' && CONFIG_KEYS.includes(x as ConfigErrorKey);
}

export function ItemPickerForm({ mode, itemId, initialData }: ItemPickerFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  /** ---- ZOD ---- */
  const ValueTypeEnum = useMemo(() => z.enum(['picker_simple', 'picker_advanced', 'note']), []);
  const ExtraTypeEnum = useMemo(() => z.enum(['string', 'number']), []);

  const PickerExtraSchema = useMemo(
    () =>
      z.object({
        key: z.enum(['extra1', 'extra2']),
        label: z.string().min(1, t('validation:required')),
        type: ExtraTypeEnum,
      }),
    [t, ExtraTypeEnum],
  );

  // NOTE: qui la modifica: se ci sono colonne/extras, allora nelle rows i campi relativi DEVONO essere valorizzati
  const PickerConfigSchema = useMemo(
    () =>
      z
        .object({
          min: z.number(),
          max: z.number(),
          interval: z.number().positive(),
          columns: z
            .array(z.string().min(1, t('validation:required')))
            .min(1)
            .max(4),
          extras: z.array(PickerExtraSchema).max(2),
          rows: z.array(
            z.object({
              key: z.string().min(1),
              cols: z.array(z.string()).max(4),
              extras: z
                .object({
                  extra1: z.union([z.string(), z.number()]).optional(),
                  extra2: z.union([z.string(), z.number()]).optional(),
                })
                .optional(),
            }),
          ),
        })
        .superRefine((cfg, ctx) => {
          // colonne: per ogni riga, i campi delle colonne esistenti devono essere non-vuoti
          cfg.rows.forEach((r, ri) => {
            for (let ci = 0; ci < cfg.columns.length; ci++) {
              const v = (r.cols?.[ci] ?? '').toString();
              if (!v.trim()) {
                ctx.addIssue({
                  code: z.ZodIssueCode.custom,
                  message: t('validation:required'),
                  path: ['rows', ri, 'cols', ci],
                });
              }
            }
          });

          // extras: se definiti, devono esserci e devono essere valorizzati (string non-vuota, number presente/finito)
          if (cfg.extras.length) {
            cfg.rows.forEach((r, ri) => {
              cfg.extras.forEach((ex) => {
                const raw = (r.extras as any)?.[ex.key];

                if (ex.type === 'string') {
                  if (typeof raw !== 'string' || !raw.trim()) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      message: t('validation:required'),
                      path: ['rows', ri, 'extras', ex.key],
                    });
                  }
                } else {
                  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
                    ctx.addIssue({
                      code: z.ZodIssueCode.custom,
                      message: t('validation:required'),
                      path: ['rows', ri, 'extras', ex.key],
                    });
                  }
                }
              });
            });
          }
        }),
    [t, PickerExtraSchema],
  );

  const PickerSimpleSchema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('validation:required')),
        type: z.literal('picker_simple'),
        min: z.number(),
        max: z.number(),
        interval: z.number().positive(),
      }),
    [t],
  );

  const PickerAdvancedSchema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('validation:required')),
        type: z.literal('picker_advanced'),
        config: PickerConfigSchema,
      }),
    [t, PickerConfigSchema],
  );

  const NoteSchema = useMemo(
    () =>
      z.object({
        label: z.string().min(1, t('validation:required')),
        type: z.literal('note'),
      }),
    [t],
  );

  const ValueSchema = useMemo(
    () => z.discriminatedUnion('type', [NoteSchema, PickerSimpleSchema, PickerAdvancedSchema]),
    [NoteSchema, PickerSimpleSchema, PickerAdvancedSchema],
  );

  const ItemSchema = useMemo(
    () =>
      z.object({
        itemLabel: z.string().min(1, t('validation:required')),
        eyeScope: z.enum(EyeScope),
        values: z.array(ValueSchema).min(1, t('validation:addAlmostOneValue')),
      }),
    [t, ValueSchema],
  );

  /** ---- errors ---- */
  type ValueFieldErrors = Partial<Record<'label' | 'type', string>> & {
    config?: Partial<Record<ConfigErrorKey, string>>;
  };
  type FieldErrors = {
    itemLabel?: string;
    valuesRoot?: string;
    values?: ValueFieldErrors[];
  };

  /** ---- initial ---- */
  const emptyState: ItemPickerFormState = {
    itemLabel: '',
    eyeScope: EyeScope.double,
    values: [
      {
        label: '',
        type: 'picker_advanced',
        config: emptyPickerConfig(),
      },
    ],
  };

  function mapItemToState(item: ItemTreeNodeDto): ItemPickerFormState {
    const itemLabel = item?.label ?? '';
    const bcva = isBcvaItemLabel(itemLabel);

    return {
      itemLabel,
      eyeScope: (item?.eyeScope as EyeScope) ?? EyeScope.double,
      values:
        Array.isArray(item?.values) && item.values.length
          ? item.values
              .slice()
              .sort((a: ValueDefDto, b: ValueDefDto) => (a.seq ?? 0) - (b.seq ?? 0))
              .map((v: ValueDefDto) => {
                const vtRaw = ((v.type as any) ?? 'picker') as string;
                if (vtRaw === 'note') return { label: v.label ?? '', type: 'note' as const };

                // legacy "picker" => advanced
                const min = normalizeNumber(v.min);
                const max = normalizeNumber(v.max);
                const interval = normalizeNumber(v.interval) || 1;

                const dataJson = (v.dataJson ?? null) as Record<string, string> | null;
                const metaJson = (v as any).metaJson as
                  | {
                      columns?: string[];
                      extras?: PickerExtra[];
                      rows?: Record<string, any>;
                    }
                  | undefined;

                const columnsFromLabel = (v.label ?? '').split('|').filter(Boolean);
                const columns = (metaJson?.columns?.length ? metaJson.columns : columnsFromLabel).filter(
                  Boolean,
                );
                const safeColumns = (columns.length ? columns : ['VAL']).slice(0, 4);

                const extras = (metaJson?.extras ?? []).slice(0, 2);

                const keys = dataJson ? Object.keys(dataJson) : buildKeys(min, max, interval);

                const rows: PickerRow[] = keys
                  .slice()
                  .sort((a, b) => Number(a) - Number(b))
                  .map((k) => {
                    const cols = (dataJson?.[k]?.split('|') ?? []).slice(0, 4);
                    while (cols.length < safeColumns.length) cols.push('');
                    const exRow = metaJson?.rows?.[k] ?? {};
                    return {
                      key: k,
                      cols,
                      extras:
                        typeof exRow === 'object' && exRow
                          ? { extra1: exRow.extra1, extra2: exRow.extra2 }
                          : {},
                    };
                  });

                const cfg: PickerConfig = { min, max, interval, columns: safeColumns, extras, rows };

                return {
                  label: v.label ?? '',
                  type: 'picker_advanced' as const,
                  config: bcva ? applyBcvaToConfig(cfg) : cfg,
                };
              })
          : emptyState.values,
    };
  }

  /** ---- state ---- */
  const [form, setForm] = useState<ItemPickerFormState>(() => {
    if (mode === 'edit' && initialData) return mapItemToState(initialData);
    return emptyState;
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [drafts, setDrafts] = useState<Record<number, PickerNumberDraft>>({});

  useEffect(() => {
    if (mode === 'edit' && initialData) {
      setForm(mapItemToState(initialData));
      setErrors({});
      setDrafts({});
    }
  }, [mode, initialData]);

  /** se cambia itemLabel e diventa BCVA, forza extras+valori SOLO sugli advanced */
  useEffect(() => {
    if (!isBcvaItemLabel(form.itemLabel)) return;
    setForm((p) => ({
      ...p,
      values: p.values.map((v) => {
        if (v.type !== 'picker_advanced') return v;
        return { ...v, config: applyBcvaToConfig(v.config) };
      }),
    }));

  }, [form.itemLabel]);

  /** ---- setters ---- */
  function setItemLabel(v: string) {
    setForm((p) => ({ ...p, itemLabel: v }));
  }

  function setEyeScope(v: EyeScope) {
    setForm((p) => ({ ...p, eyeScope: v }));
  }

  function addValue(type: ValueType) {
    setForm((p) => ({
      ...p,
      values: [
        ...p.values,
        type === 'note'
          ? { label: '', type: 'note' }
          : type === 'picker_simple'
            ? { label: '', type: 'picker_simple', min: 0, max: 1, interval: 0.1 }
            : {
                label: '',
                type: 'picker_advanced',
                config: isBcvaItemLabel(p.itemLabel)
                  ? applyBcvaToConfig(emptyPickerConfig())
                  : emptyPickerConfig(),
              },
      ],
    }));
  }

  function removeValue(index: number) {
    setForm((p) => ({
      ...p,
      values: p.values.filter((_, i) => i !== index),
    }));
    setDrafts((p) => {
      const next = { ...p };
      delete next[index];
      return next;
    });
  }

  function updateValue(index: number, patch: Partial<ItemPickerFormState['values'][number]>) {
    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => (i === index ? ({ ...v, ...patch } as any) : v)),
    }));
  }

  function updatePickerConfig(index: number, patch: Partial<PickerConfig>) {
    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => {
        if (i !== index || v.type !== 'picker_advanced') return v;
        const nextCfg = { ...v.config, ...patch };
        return { ...v, config: isBcvaItemLabel(p.itemLabel) ? applyBcvaToConfig(nextCfg) : nextCfg };
      }),
    }));
  }

  function regenPickerRows(index: number) {
    const bcva = isBcvaItemLabel(form.itemLabel);

    setForm((p) => ({
      ...p,
      values: p.values.map((v, i) => {
        if (i !== index || v.type !== 'picker_advanced') return v;

        const { min, max, interval, columns, extras, rows } = v.config;
        const keys = buildKeys(min, max, interval);

        const oldByKey = new Map(rows.map((r) => [r.key, r]));
        const nextRows: PickerRow[] = keys.map((k) => {
          const old = oldByKey.get(k);
          const cols = old?.cols ? [...old.cols] : [];
          while (cols.length < columns.length) cols.push('');

          const nextExtras: PickerRow['extras'] = old?.extras ? { ...old.extras } : {};

          for (const ex of extras) {
            const raw = (nextExtras as any)?.[ex.key];
            (nextExtras as any)[ex.key] =
              ex.type === 'number' ? normalizeNumber(raw) : typeof raw === 'string' ? raw : '';
          }

          return { key: k, cols: cols.slice(0, 4), extras: nextExtras };
        });

        const nextCfg = { ...v.config, rows: nextRows };
        return { ...v, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
      }),
    }));
  }

  function validate(current: ItemPickerFormState) {
    const res = ItemSchema.safeParse(current);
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

        if (typeof idx === 'number') {
          perValue[idx] = perValue[idx] ?? {};

          if (key === 'label' || key === 'type') perValue[idx][key] = issue.message;

          if (key === 'config') {
            perValue[idx].config = perValue[idx].config ?? {};
            const ck = issue.path[3];
            if (isConfigErrorKey(ck)) perValue[idx].config![ck] = issue.message;
          }
        }
      }
    }

    if (perValue.length > 0) nextErrors.values = perValue;
    setErrors(nextErrors);
    return { ok: false as const };
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const normalized: ItemPickerFormState = {
      ...form,
      values: form.values.map((v) => {
        if (v.type === 'picker_advanced') {
          return { ...v, label: createPickerLabel(v.config.columns) };
        }
        return v;
      }),
    };

    const res = validate(normalized);
    if (!res.ok) return;

    const payload = {
      templateVersionId: 1,
      type: 'picker',
      label: res.data.itemLabel,
      eyeScope: res.data.eyeScope,
      values: res.data.values.map((v: any, seq: number) => {
        if (v.type === 'note') {
          return { seq, label: v.label, type: 'note' };
        }

        // SIMPLE: solo label/min/max/interval, niente dataJson/metaJson
        if (v.type === 'picker_simple') {
          return {
            seq,
            label: v.label,
            type: 'picker',
            min: v.min,
            max: v.max,
            interval: v.interval,
          };
        }

        // ADVANCED: come ora, con regola metaJson solo se dataJson ha valori
        const dataJson: Record<string, string> = {};
        const metaRows: Record<string, any> = {};

        for (const r of v.config.rows) {
          const rowStr = (r.cols ?? []).slice(0, v.config.columns.length).join('|');
          dataJson[r.key] = rowStr;

          if (v.config.extras.length) {
            metaRows[r.key] = {
              extra1:
                v.config.extras.find((x: any) => x.key === 'extra1')?.type === 'number'
                  ? normalizeNumber(r.extras?.extra1)
                  : typeof r.extras?.extra1 === 'string'
                    ? r.extras.extra1
                    : '',
              extra2:
                v.config.extras.find((x: any) => x.key === 'extra2')?.type === 'number'
                  ? normalizeNumber(r.extras?.extra2)
                  : typeof r.extras?.extra2 === 'string'
                    ? r.extras.extra2
                    : '',
            };
          }
        }

        const hasAnyData = Object.values(dataJson).some(
          (s) =>
            String(s ?? '')
              .replace(/\|/g, '')
              .trim() !== '',
        );
        const finalDataJson = hasAnyData ? dataJson : {};

        const metaJson =
          hasAnyData && (v.config.extras.length || v.config.columns.length)
            ? {
                columns: v.config.columns.slice(0, 4),
                extras: v.config.extras.slice(0, 2),
                rows: v.config.extras.length ? metaRows : {},
              }
            : null;

        return {
          seq,
          label: v.label,
          type: 'picker',
          min: v.config.min,
          max: v.config.max,
          interval: v.config.interval,
          dataJson: finalDataJson,
          metaJson,
        };
      }),
    };

    console.log('Sono il picker', payload);

    // try {
    //   if (mode === 'create') {
    //     await createNewItemApi(payload as any);
    //     notifyHelper.success(t('items:add.title'), t('items:add.success'));
    //   } else {
    //     if (!itemId) throw new Error('Missing itemId for edit');
    //     await updateItemApi(itemId, payload as any);
    //     notifyHelper.success(t('items:edit.title'), t('items:edit.success'));
    //   }
    //
    //   await queryClient.invalidateQueries({
    //     queryKey: ['itemDefsTree', payload.templateVersionId, 'ACTIVE', ''],
    //   });
    //
    //   if (mode === 'edit' && itemId) {
    //     await queryClient.invalidateQueries({ queryKey: ['itemDef', itemId] });
    //   }
    //
    //   navigate('/items');
    // } catch (e: unknown) {
    //   console.error(e);
    //   const message = e instanceof Error ? e.message : 'Errore inatteso';
    //   notifyHelper.error(mode === 'edit' ? t('items:edit.title') : t('items:add.title'), message);
    // }
  }

  const bcva = isBcvaItemLabel(form.itemLabel);

  return (
    <Form onSubmit={onSubmit} className="space-y-4 bg-white">
      <div className="grid gap-8 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label className="block text-sm font-medium">{t('label')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={form.itemLabel}
            onChange={(e) => setItemLabel(e.target.value)}
            placeholder={t('forms:items.picker.placeholderItem')}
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
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addValue('picker_advanced')}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            >
              {t('forms:items.picker.addPickerAdvanced')}
            </button>
            <button
              type="button"
              onClick={() => addValue('picker_simple')}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            >
              {t('forms:items.picker.addPickerSimple')}
            </button>
            <button
              type="button"
              onClick={() => addValue('note')}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
            >
              {t('forms:items.picker.addNote')}
            </button>
          </div>
        </div>

        {errors.valuesRoot && <p className="text-sm text-red-600">{errors.valuesRoot}</p>}

        <div className="space-y-3">
          {form.values.map((v, index) => {
            const ve = errors.values?.[index];

            const typeValue: ValueType = v.type;

            return (
              <div key={index} className="rounded-lg border border-gray-200 p-3">
                <div className="grid gap-8 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <Label className="block text-sm font-medium">{t('label')}</Label>
                    <input
                      className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:border-gray-200 disabled:bg-gray-50 disabled:text-gray-500 disabled:shadow-none"
                      value={v.type === 'picker_advanced' ? createPickerLabel(v.config.columns) : v.label}
                      disabled={v.type === 'picker_advanced'}
                      onChange={(e) => updateValue(index, { label: e.target.value } as any)}
                      placeholder={t('forms:items.picker.placeholderValue')}
                    />
                    {ve?.label && <p className="text-sm text-red-600">{ve.label}</p>}
                  </div>

                  <div>
                    <Label className="block text-sm font-medium">{t('type')}</Label>
                    <Select
                      options={[
                        { value: 'picker_simple', label: 'picker semplice' },
                        { value: 'picker_advanced', label: 'picker avanzato' },
                        { value: 'note', label: 'note' },
                      ]}
                      defaultValue={typeValue}
                      placeholder={t('select')}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2"
                      onChange={(e) => {
                        const next = e as ValueType;
                        if (next === v.type) return;

                        // conserva il più possibile il label
                        const currentLabel =
                          v.type === 'picker_advanced' ? createPickerLabel(v.config.columns) : v.label;

                        if (next === 'note') {
                          updateValue(index, { type: 'note', label: currentLabel } as any);
                        } else if (next === 'picker_simple') {
                          // se arriviamo da advanced, prendiamo min/max/interval
                          if (v.type === 'picker_advanced') {
                            updateValue(index, {
                              type: 'picker_simple',
                              label: currentLabel,
                              min: v.config.min,
                              max: v.config.max,
                              interval: v.config.interval,
                            } as any);
                          } else {
                            updateValue(index, {
                              type: 'picker_simple',
                              label: currentLabel,
                              min: (v as any).min ?? 0,
                              max: (v as any).max ?? 1,
                              interval: (v as any).interval ?? 0.1,
                            } as any);
                          }
                        } else {
                          // picker_advanced
                          const cfg = v.type === 'picker_advanced' ? v.config : emptyPickerConfig();

                          updateValue(index, {
                            type: 'picker_advanced',
                            label: currentLabel,
                            config: bcva ? applyBcvaToConfig(cfg) : cfg,
                          } as any);
                        }

                        setDrafts((p) => {
                          const nextDrafts = { ...p };
                          delete nextDrafts[index];
                          return nextDrafts;
                        });
                      }}
                    />
                    {ve?.type && <p className="text-sm text-red-600">{ve.type}</p>}
                  </div>
                </div>

                {/* PICKER SEMPLICE */}
                {v.type === 'picker_simple' && (
                  <div className="mt-4 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <Label className="block text-sm font-medium">{t('min')}</Label>
                        <input
                          className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                          value={String(v.min)}
                          onChange={(e) =>
                            updateValue(index, { min: normalizeNumber(e.target.value) } as any)
                          }
                        />
                      </div>

                      <div>
                        <Label className="block text-sm font-medium">{t('max')}</Label>
                        <input
                          className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                          value={String(v.max)}
                          onChange={(e) =>
                            updateValue(index, { max: normalizeNumber(e.target.value) } as any)
                          }
                        />
                      </div>

                      <div>
                        <Label className="block text-sm font-medium">{t('interval')}</Label>
                        <input
                          className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                          value={String(v.interval)}
                          onChange={(e) => {
                            const parsed = normalizeNumber(e.target.value);
                            const interval = Math.max(0.0001, parsed || 0.1);
                            updateValue(index, { interval } as any);
                          }}
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-xs text-gray-700">
                      Picker semplice: invia solo <b>label/min/max/interval</b>. <b>dataJson</b> e{' '}
                      <b>metaJson</b> non vengono inviati.
                    </div>
                  </div>
                )}

                {/* PICKER AVANZATO */}
                {v.type === 'picker_advanced' && (
                  <div className="mt-4 space-y-4">
                    {(() => {
                      const draft = getDraft(index, v.config, drafts);

                      return (
                        <div className="grid gap-4 sm:grid-cols-3">
                          <div>
                            <Label className="block text-sm font-medium">{t('min')}</Label>
                            <input
                              className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                              value={draft.min}
                              onChange={(e) =>
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, min: e.target.value },
                                }))
                              }
                              onBlur={() => {
                                const min = normalizeNumber(draft.min);
                                updatePickerConfig(index, { min });
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, min: String(min) },
                                }));
                                regenPickerRows(index);
                              }}
                            />
                          </div>

                          <div>
                            <Label className="block text-sm font-medium">{t('max')}</Label>
                            <input
                              className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                              value={draft.max}
                              onChange={(e) =>
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, max: e.target.value },
                                }))
                              }
                              onBlur={() => {
                                const max = normalizeNumber(draft.max);
                                updatePickerConfig(index, { max });
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, max: String(max) },
                                }));
                                regenPickerRows(index);
                              }}
                            />
                          </div>

                          <div>
                            <Label className="block text-sm font-medium">{t('interval')}</Label>
                            <input
                              className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                              value={draft.interval}
                              onChange={(e) =>
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, interval: e.target.value },
                                }))
                              }
                              onBlur={() => {
                                const parsed = normalizeNumber(draft.interval);
                                const interval = Math.max(0.0001, parsed || v.config.interval || 0.1);
                                updatePickerConfig(index, { interval });
                                setDrafts((p) => ({
                                  ...p,
                                  [index]: { ...draft, interval: String(interval) },
                                }));
                                regenPickerRows(index);
                              }}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    <div className="rounded-lg border border-gray-100 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-sm font-semibold">
                          {t('columns')} <span className={'font-light lowercase'}>({t('max')} 4)</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                            disabled={v.config.columns.length >= 4}
                            onClick={() => {
                              updatePickerConfig(index, {
                                columns: [
                                  ...v.config.columns,
                                  `Label colonna ${v.config.columns.length + 1}`,
                                ],
                              });
                              setForm((p) => ({
                                ...p,
                                values: p.values.map((vv, ii) => {
                                  if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                  const nextRows = vv.config.rows.map((r) => ({
                                    ...r,
                                    cols: [...(r.cols ?? []), ''].slice(0, 4),
                                  }));
                                  const nextCfg = { ...vv.config, rows: nextRows };
                                  return { ...vv, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                                }),
                              }));
                            }}
                          >
                            {t('forms:items.picker.addCol')}
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                            disabled={v.config.columns.length <= 1}
                            onClick={() => {
                              updatePickerConfig(index, { columns: v.config.columns.slice(0, -1) });
                              setForm((p) => ({
                                ...p,
                                values: p.values.map((vv, ii) => {
                                  if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                  const nextRows = vv.config.rows.map((r) => ({
                                    ...r,
                                    cols: (r.cols ?? []).slice(0, Math.max(1, vv.config.columns.length - 1)),
                                  }));
                                  const nextCfg = { ...vv.config, rows: nextRows };
                                  return { ...vv, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                                }),
                              }));
                            }}
                          >
                            {t('forms:items.picker.removeCol')}
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-4">
                        {v.config.columns.map((c, ci) => (
                          <div key={ci}>
                            <Label className="block text-xs font-medium">
                              {t('column')} {ci + 1}
                            </Label>
                            <input
                              className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2"
                              value={c}
                              onChange={(e) => {
                                const next = v.config.columns.slice();
                                next[ci] = e.target.value;
                                updatePickerConfig(index, { columns: next });

                                setForm((p) => ({
                                  ...p,
                                  values: p.values.map((vv, ii) => {
                                    if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                    const nextRows = vv.config.rows.map((r) => {
                                      const cols = (r.cols ?? []).slice(0, 4);
                                      while (cols.length < next.length) cols.push('');
                                      return { ...r, cols: cols.slice(0, 4) };
                                    });
                                    const nextCfg = { ...vv.config, rows: nextRows };
                                    return { ...vv, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                                  }),
                                }));
                              }}
                            />
                          </div>
                        ))}
                      </div>

                      {ve?.config?.columns && (
                        <p className="mt-2 text-sm text-red-600">{ve.config.columns}</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-gray-100 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-sm font-semibold">
                          {t('forms:items.picker.extraFields')}
                          <span className={'font-light lowercase'}>
                            {' '}
                            ({t('optional')}, {t('max')} 2)
                          </span>
                        </div>

                        {!bcva && (
                          <div className="flex gap-2">
                            <button
                              type="button"
                              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                              disabled={v.config.extras.length >= 2}
                              onClick={() => {
                                const nextKey = v.config.extras.find((x) => x.key === 'extra1')
                                  ? 'extra2'
                                  : 'extra1';
                                updatePickerConfig(index, {
                                  extras: [
                                    ...v.config.extras,
                                    {
                                      key: nextKey,
                                      label: nextKey === 'extra1' ? 'Label extra 1' : 'Label extra 2',
                                      type: 'string',
                                    },
                                  ],
                                });
                                setForm((p) => ({
                                  ...p,
                                  values: p.values.map((vv, ii) => {
                                    if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                    const nextRows = vv.config.rows.map((r) => ({
                                      ...r,
                                      extras: { ...(r.extras ?? {}), [nextKey]: '' },
                                    }));
                                    return { ...vv, config: { ...vv.config, rows: nextRows } };
                                  }),
                                }));
                              }}
                            >
                              {t('forms:items.picker.addExtraFields')}
                            </button>

                            <button
                              type="button"
                              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
                              disabled={v.config.extras.length === 0}
                              onClick={() => {
                                const removed = v.config.extras[v.config.extras.length - 1];
                                updatePickerConfig(index, { extras: v.config.extras.slice(0, -1) });
                                setForm((p) => ({
                                  ...p,
                                  values: p.values.map((vv, ii) => {
                                    if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                    const nextRows = vv.config.rows.map((r) => {
                                      const ex = { ...(r.extras ?? {}) };
                                      delete (ex as any)[removed.key];
                                      return { ...r, extras: ex };
                                    });
                                    return { ...vv, config: { ...vv.config, rows: nextRows } };
                                  }),
                                }));
                              }}
                            >
                              {t('forms:items.picker.removeExtraFields')}
                            </button>
                          </div>
                        )}
                      </div>

                      {bcva && (
                        <div className="mb-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                          BCVA PER LONTANO: “Grado di disabilità visiva” e “Score” sono auto-compilati in base
                          alla Key.
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2">
                        {v.config.extras.map((ex, ei) => (
                          <div key={ex.key} className="rounded-lg border border-gray-200 p-3">
                            <div className="mb-2 text-xs text-gray-500">{`${t('extra')} ${ei + 1}`}</div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <Label className="block text-xs font-medium">{t('label')}</Label>
                                <input
                                  className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50"
                                  value={ex.label}
                                  disabled={bcva}
                                  placeholder={t('forms:items.picker.placeholderExtra')}
                                  onChange={(e) => {
                                    if (bcva) return;
                                    const next = v.config.extras.slice();
                                    next[ei] = { ...next[ei], label: e.target.value };
                                    updatePickerConfig(index, { extras: next });
                                  }}
                                />
                              </div>
                              <div>
                                <Label className="block text-xs font-medium">{t('type')}</Label>
                                <Select
                                  options={[
                                    { value: 'string', label: 'string' },
                                    { value: 'number', label: 'number' },
                                  ]}
                                  defaultValue={ex.type}
                                  placeholder={t('select')}
                                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                  onChange={(e) => {
                                    if (bcva) return;
                                    const nextType = e as ExtraType;

                                    const next = v.config.extras.slice();
                                    next[ei] = { ...next[ei], type: nextType };
                                    updatePickerConfig(index, { extras: next });

                                    setForm((p) => ({
                                      ...p,
                                      values: p.values.map((vv, ii) => {
                                        if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                        const nextRows = vv.config.rows.map((r) => {
                                          const raw = (r.extras as any)?.[ex.key];
                                          const val =
                                            nextType === 'number'
                                              ? normalizeNumber(raw)
                                              : typeof raw === 'string'
                                                ? raw
                                                : '';
                                          return { ...r, extras: { ...(r.extras ?? {}), [ex.key]: val } };
                                        });
                                        return { ...vv, config: { ...vv.config, rows: nextRows } };
                                      }),
                                    }));
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-gray-100 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="text-sm font-semibold">{t('rows')}</div>
                      </div>

                      <div className="overflow-auto rounded-lg border border-gray-200">
                        <table className="min-w-full text-sm">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-3 py-2 text-left font-semibold">Key</th>
                              {v.config.columns.map((c, ci) => (
                                <th key={ci} className="px-3 py-2 text-left font-semibold">
                                  {c}
                                </th>
                              ))}
                              {v.config.extras.map((ex) => (
                                <th key={ex.key} className="px-3 py-2 text-left font-semibold">
                                  {ex.label || ex.key}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {v.config.rows.map((r, ri) => (
                              <tr key={r.key} className="border-t">
                                <td className="px-3 py-2 font-mono text-xs">{r.key}</td>

                                {v.config.columns.map((_, ci) => (
                                  <td key={ci} className="px-3 py-2">
                                    <input
                                      className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2"
                                      value={(r.cols?.[ci] ?? '') as string}
                                      onChange={(e) => {
                                        setForm((p) => ({
                                          ...p,
                                          values: p.values.map((vv, ii) => {
                                            if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                            const nextRows = vv.config.rows.map((rr, rri) => {
                                              if (rri !== ri) return rr;
                                              const nextCols = (rr.cols ?? []).slice();
                                              nextCols[ci] = e.target.value;
                                              return { ...rr, cols: nextCols.slice(0, 4) };
                                            });
                                            return { ...vv, config: { ...vv.config, rows: nextRows } };
                                          }),
                                        }));
                                      }}
                                    />
                                  </td>
                                ))}

                                {v.config.extras.map((ex) => (
                                  <td key={ex.key} className="px-3 py-2">
                                    <input
                                      className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50"
                                      disabled={bcva} // BCVA: auto
                                      value={
                                        ex.type === 'number'
                                          ? String((r.extras as any)?.[ex.key] ?? 0)
                                          : String((r.extras as any)?.[ex.key] ?? '')
                                      }
                                      onChange={(e) => {
                                        if (bcva) return;
                                        const val =
                                          ex.type === 'number'
                                            ? normalizeNumber(e.target.value)
                                            : e.target.value;
                                        setForm((p) => ({
                                          ...p,
                                          values: p.values.map((vv, ii) => {
                                            if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                            const nextRows = vv.config.rows.map((rr, rri) => {
                                              if (rri !== ri) return rr;
                                              return {
                                                ...rr,
                                                extras: { ...(rr.extras ?? {}), [ex.key]: val },
                                              };
                                            });
                                            return { ...vv, config: { ...vv.config, rows: nextRows } };
                                          }),
                                        }));
                                      }}
                                    />
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="mt-2 text-xs text-gray-600">
                        Nota: con la nuova validazione, se ci sono colonne/extras, i campi nelle righe devono
                        essere compilati.
                      </div>
                    </div>
                  </div>
                )}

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
            setDrafts({});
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
