import React, { useEffect, useMemo, useState } from 'react';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import Button from '@fe/app/components/ui/button/Button';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { EyeScope, FormMode, ItemTreeNodeDto, ItemTreeResponseDto, ValueDefDto } from '@eyesup/contracts';
import Form from '@fe/app/components/form/Form';

import { PickerSimpleSection } from '@fe/app/components/form/items/picker/components/PickerSimpleSection';
import { ValueCard } from '@fe/app/components/form/items/picker/components/ValueCard';
import { RowsTable } from '@fe/app/components/form/items/picker/components/RowsTable';
import { ColumnsEditor } from '@fe/app/components/form/items/picker/components/ColumnsEditor';
import { ExtrasEditor } from '@fe/app/components/form/items/picker/components/ExtrasEditor';
import { PlusIcon } from '@fe/app/icons';
import { createNewItemApi, updateItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { useNavigate } from 'react-router-dom';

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
type ConfigErrorKey = 'min' | 'max' | 'interval' | 'columns' | 'extras' | 'rows';
const CONFIG_KEYS: ConfigErrorKey[] = ['min', 'max', 'interval', 'columns', 'extras', 'rows'];
function isConfigErrorKey(x: unknown): x is ConfigErrorKey {
  return typeof x === 'string' && CONFIG_KEYS.includes(x as ConfigErrorKey);
}

/** ---- initial ---- */
const EMPTY_STATE: ItemPickerFormState = {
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
            const vtRaw = (v.type ?? 'picker') as string;
            if (vtRaw === 'note') return { label: v.label ?? '', type: 'note' as const };

            // legacy "picker" => advanced
            const min = normalizeNumber(v.min);
            const max = normalizeNumber(v.max);
            const interval = normalizeNumber(v.interval) || 1;

            const dataJson = (v.dataJson ?? null) as Record<string, string> | null;
            const metaJson = v.metaJson as
              | {
                columns?: string[];
                extras?: PickerExtra[];
                rows?: Record<string, { extra1?: string | number; extra2?: string | number }>;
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
                const exRow = (metaJson?.rows?.[k] as { extra1?: string | number; extra2?: string | number } | undefined) ?? {};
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
        : EMPTY_STATE.values,
  };
}

export function ItemPickerForm({ mode, itemId, initialData }: ItemPickerFormProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  /** ---- ZOD ---- */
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

  // NOTE: se ci sono colonne/extras, allora nelle rows i campi relativi DEVONO essere valorizzati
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

          // extras: se definiti, devono esserci e devono essere valorizzati
          if (cfg.extras.length) {
            cfg.rows.forEach((r, ri) => {
              cfg.extras.forEach((ex) => {
                const raw = (r.extras)?.[ex.key];

                if (ex.type === 'string') {
                  if (typeof raw !== 'string' || !raw.trim()) {
                    ctx.addIssue({
                      code: 'custom',
                      message: t('validation:required'),
                      path: ['rows', ri, 'extras', ex.key],
                    });
                  }
                } else {
                  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
                    ctx.addIssue({
                      code: 'custom',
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

  const [form, setForm] = useState<ItemPickerFormState>(() => {
    if (mode === 'edit' && initialData) return mapItemToState(initialData);
    return EMPTY_STATE;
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
      values: p.values.map((v, i) => (i === index ? ({ ...v, ...patch } as typeof v) : v)),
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

          // Sync first column with key
          cols[0] = k;

          const nextExtras: PickerRow['extras'] = old?.extras ? { ...old.extras } : {};

          for (const ex of extras) {
            const raw = nextExtras?.[ex.key];
            nextExtras[ex.key] =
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

          if (key === 'label' || key === 'type') {
            perValue[idx][key] = issue.message;
          }

          if (key === 'config') {
            perValue[idx].config = perValue[idx].config ?? {};

            const ck = issue.path[3];

            // errors classici config: min/max/interval/columns/extras
            if (isConfigErrorKey(ck)) {
              perValue[idx].config[ck] = issue.message;
            }

            // errors da superRefine su rows -> metti un errore aggregato visibile sotto la tabella
            if (ck === 'rows') {
              perValue[idx].config.rows = t('validation:required');
            }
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
        if (v.type === 'picker_advanced') return { ...v, label: createPickerLabel(v.config.columns) };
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
      values: res.data.values.map((v, seq: number) => {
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

        // ADVANCED
        const dataJson: Record<string, string> = {};
        const metaRows: Record<string, { extra1?: string | number; extra2?: string | number }> = {};

        for (const r of v.config.rows) {
          dataJson[r.key] = (r.cols ?? []).slice(0, v.config.columns.length).join('|');

          if (v.config.extras.length) {
            metaRows[r.key] = {
              extra1:
                v.config.extras.find(x => x.key === 'extra1')?.type === 'number'
                  ? normalizeNumber(r.extras?.extra1)
                  : typeof r.extras?.extra1 === 'string'
                    ? r.extras.extra1
                    : '',
              extra2:
                v.config.extras.find(x => x.key === 'extra2')?.type === 'number'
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
    try {
      if (mode === 'create') {
        await createNewItemApi(payload as object);
        notifyHelper.success(t('items:add.title'), t('items:add.success'));
      } else {
        if (!itemId) throw new Error('Missing itemId for edit');
        const updated: ItemTreeResponseDto = await updateItemApi(itemId, payload as object);
        //aggiorno la cache
        queryClient.setQueryData(['itemDef', itemId], updated);
        notifyHelper.success(t('items:edit.title'), t('items:edit.success'));
      }

      await queryClient.invalidateQueries({
        queryKey: ['itemDefsTree', payload.templateVersionId, 'ACTIVE', ''],
      });

      navigate('/items');
    } catch (e: unknown) {
      console.error(e);
      const message = e instanceof Error ? e.message : 'Errore inatteso';
      notifyHelper.error(mode === 'edit' ? t('items:edit.title') : t('items:add.title'), message);
    }
  }

  const bcva = isBcvaItemLabel(form.itemLabel);

  return (
    <Form onSubmit={onSubmit} className="space-y-8 bg-white dark:bg-transparent">
      {/* --- SEZIONE INFORMAZIONI GENERALI --- */}
      <div className="flex flex-col p-5 lg:p-6">
        <h3 className="mb-5 flex items-center gap-2 text-sm font-bold tracking-widest text-gray-400 uppercase">
          <span className="bg-brand-500 h-1 w-4 rounded-full"></span>
          {t('forms:items.common.generalInfo')}
        </h3>
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-8 lg:col-span-9">
            <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
              {t('label')}
            </Label>
            <input
              className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
              value={form.itemLabel}
              onChange={(e) => setItemLabel(e.target.value)}
              placeholder={t('forms:items.picker.placeholderItem')}
            />
            {errors.itemLabel && <p className="mt-1 text-xs text-red-500">{errors.itemLabel}</p>}
          </div>
          <div className="md:col-span-4 lg:col-span-3">
            <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
              {t('eyeScope')}
            </Label>
            <Select
              options={[
                { value: EyeScope.double, label: t('forms:items.common.separateEyes') },
                { value: EyeScope.single, label: t('forms:items.common.bothEyes') },
              ]}
              defaultValue={form.eyeScope}
              placeholder={t('select')}
              className="w-full"
              onChange={(e) => setEyeScope(e as EyeScope)}
            />
          </div>
        </div>
      </div>

      {/* --- SEZIONE DEFINIZIONI VALORI --- */}
      <div className="space-y-6 p-5 lg:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold tracking-widest text-gray-400 uppercase">
            <span className="bg-brand-500 h-1 w-4 rounded-full"></span>
            {t('forms:items.picker.valueDefinitions')}
          </h3>
        </div>

        {errors.valuesRoot && <p className="text-sm text-red-600">{errors.valuesRoot}</p>}

        <div className="space-y-3">
          {form.values.map((v, index) => {
            const ve = errors.values?.[index];
            const typeValue = v.type as ValueType;

            return (
              <ValueCard
                key={index}
                index={index}
                valueLabel={v.label}
                type={typeValue}
                isAdvanced={v.type === 'picker_advanced'}
                isSimple={v.type === 'picker_simple'}
                computedLabelForAdvanced={
                  v.type === 'picker_advanced' ? createPickerLabel(v.config.columns) : undefined
                }
                labelError={ve?.label}
                typeError={ve?.type}
                onChangeLabel={(next) => updateValue(index, { label: next })}
                onChangeType={(next) => {
                  if (next === v.type) return;

                  const currentLabel =
                    v.type === 'picker_advanced' ? createPickerLabel(v.config.columns) : v.label;

                  if (next === 'note') {
                    updateValue(index, { type: 'note', label: currentLabel });
                  } else if (next === 'picker_simple') {
                    if (v.type === 'picker_advanced') {
                      updateValue(index, {
                        type: 'picker_simple',
                        label: currentLabel,
                        min: v.config.min,
                        max: v.config.max,
                        interval: v.config.interval,
                      });
                    } else {
                      const sv = v as PickerSimpleValueState;
                      updateValue(index, {
                        type: 'picker_simple',
                        label: currentLabel,
                        min: sv.min ?? 0,
                        max: sv.max ?? 1,
                        interval: sv.interval ?? 0.1,
                      });
                    }
                  } else {
                    const cfg = v.type === 'picker_advanced' ? v.config : emptyPickerConfig();
                    updateValue(index, {
                      type: 'picker_advanced',
                      label: currentLabel,
                      config: bcva ? applyBcvaToConfig(cfg) : cfg,
                    });
                  }

                  setDrafts((p) => {
                    const nextDrafts = { ...p };
                    delete nextDrafts[index];
                    return nextDrafts;
                  });
                }}
                onRemove={() => removeValue(index)}
                disableRemove={form.values.length === 1}
                simpleSection={
                  v.type === 'picker_simple' ? (
                    <PickerSimpleSection
                      min={v.min}
                      max={v.max}
                      interval={v.interval}
                      normalizeNumber={normalizeNumber}
                      onChange={(patch) => updateValue(index, patch)}
                    />
                  ) : null
                }
                advancedSection={
                  v.type === 'picker_advanced' ? (
                    <div className="mt-4 space-y-4">
                      {(() => {
                        const draft = getDraft(index, v.config, drafts);

                        return (
                          <div className="rounded-xl border bg-white p-5 shadow-sm dark:bg-white/5">
                            <div className="mb-4 flex items-center justify-between">
                              <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                                {t('forms:items.picker.configLabel')}
                              </span>
                            </div>
                            <div className="grid gap-5 sm:grid-cols-3">
                              <div className="flex flex-col gap-1.5">
                                <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                                  {t('min')}
                                </Label>
                                <input
                                  className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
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

                              <div className="flex flex-col gap-1.5">
                                <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                                  {t('max')}
                                </Label>
                                <input
                                  className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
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

                              <div className="flex flex-col gap-1.5">
                                <Label className="block text-[10px] font-bold tracking-wider text-gray-400 uppercase">
                                  {t('interval')}
                                </Label>
                                <input
                                  className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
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
                          </div>
                        );
                      })()}

                      <ColumnsEditor
                        columns={v.config.columns}
                        error={ve?.config?.columns}
                        onAdd={() => {
                          updatePickerConfig(index, {
                            columns: [...v.config.columns, `Label colonna ${v.config.columns.length + 1}`],
                          });

                          setForm((p) => ({
                            ...p,
                            values: p.values.map((vv, ii) => {
                              if (ii !== index || vv.type !== 'picker_advanced') return vv;
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => ({
                                ...r,
                                cols: [...(r.cols ?? []), ''].slice(0, 4),
                              }));
                              const nextCfg = { ...vva.config, rows: nextRows };
                              return { ...vva, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                            }),
                          }));
                        }}
                        onRemove={() => {
                          updatePickerConfig(index, { columns: v.config.columns.slice(0, -1) });

                          setForm((p) => ({
                            ...p,
                            values: p.values.map((vv, ii) => {
                              if (ii !== index || vv.type !== 'picker_advanced') return vv;
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => ({
                                ...r,
                                cols: (r.cols ?? []).slice(0, Math.max(1, vva.config.columns.length - 1)),
                              }));
                              const nextCfg = { ...vva.config, rows: nextRows };
                              return { ...vva, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                            }),
                          }));
                        }}
                        onChangeLabel={(ci, value) => {
                          const next = v.config.columns.slice();
                          next[ci] = value;
                          updatePickerConfig(index, { columns: next });

                          setForm((p) => ({
                            ...p,
                            values: p.values.map((vv, ii) => {
                              if (ii !== index || vv.type !== 'picker_advanced') return vv;
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => {
                                const cols = (r.cols ?? []).slice(0, 4);
                                while (cols.length < next.length) cols.push('');
                                return { ...r, cols: cols.slice(0, 4) };
                              });
                              const nextCfg = { ...vva.config, rows: nextRows };
                              return { ...vva, config: bcva ? applyBcvaToConfig(nextCfg) : nextCfg };
                            }),
                          }));
                        }}
                      />

                      <ExtrasEditor
                        extras={v.config.extras}
                        bcvaLocked={bcva}
                        onAdd={() => {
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
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => ({
                                ...r,
                                extras: { ...(r.extras ?? {}), [nextKey]: '' },
                              }));
                              return { ...vva, config: { ...vva.config, rows: nextRows } };
                            }),
                          }));
                        }}
                        onRemove={() => {
                          const removed = v.config.extras[v.config.extras.length - 1];

                          updatePickerConfig(index, { extras: v.config.extras.slice(0, -1) });

                          setForm((p) => ({
                            ...p,
                            values: p.values.map((vv, ii) => {
                              if (ii !== index || vv.type !== 'picker_advanced') return vv;
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => {
                                const ex = { ...(r.extras ?? {}) };
                                delete ex[removed.key];
                                return { ...r, extras: ex };
                              });
                              return { ...vva, config: { ...vva.config, rows: nextRows } };
                            }),
                          }));
                        }}
                        onChangeLabel={(ei, value) => {
                          if (bcva) return;
                          const next = v.config.extras.slice();
                          next[ei] = { ...next[ei], label: value };
                          updatePickerConfig(index, { extras: next });
                        }}
                        onChangeType={(ei, nextType) => {
                          if (bcva) return;

                          const next = v.config.extras.slice();
                          const ex = next[ei];
                          next[ei] = { ...ex, type: nextType };
                          updatePickerConfig(index, { extras: next });

                          setForm((p) => ({
                            ...p,
                            values: p.values.map((vv, ii) => {
                              if (ii !== index || vv.type !== 'picker_advanced') return vv;
                              const vva = vv as PickerAdvancedValueState;
                              const nextRows = vva.config.rows.map((r) => {
                                const raw = r.extras?.[ex.key as keyof NonNullable<PickerRow['extras']>];
                                const val =
                                  nextType === 'number'
                                    ? normalizeNumber(raw)
                                    : typeof raw === 'string'
                                      ? raw
                                      : '';
                                return { ...r, extras: { ...(r.extras ?? {}), [ex.key]: val } };
                              });
                              return { ...vva, config: { ...vva.config, rows: nextRows } };
                            }),
                          }));
                        }}
                      />

                      <div className="rounded-lg border p-3 shadow-sm">
                        <div className="mb-2 flex items-center justify-between">
                          <div className="text-sm font-semibold">{t('rows')}</div>
                        </div>

                        <RowsTable
                          columns={v.config.columns}
                          extras={v.config.extras}
                          rows={v.config.rows}
                          bcvaDisableExtras={bcva}
                          onChangeCol={(ri, ci, value) => {
                            if (ci === 0) return; // safety: column 0 is read-only key
                            setForm((p) => ({
                              ...p,
                              values: p.values.map((vv, ii) => {
                                if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                const vva = vv as PickerAdvancedValueState;
                                const nextRows = vva.config.rows.map((rr, rri) => {
                                  if (rri !== ri) return rr;
                                  const nextCols = (rr.cols ?? []).slice();
                                  nextCols[ci] = value;
                                  return { ...rr, cols: nextCols.slice(0, 4) };
                                });
                                return { ...vva, config: { ...vva.config, rows: nextRows } };
                              }),
                            }));
                          }}
                          onChangeExtra={(ri, extraKey, rawValue) => {
                            if (bcva) return;

                            const ex = v.config.extras.find((x) => x.key === extraKey);
                            const val = ex?.type === 'number' ? normalizeNumber(rawValue) : rawValue;

                            setForm((p) => ({
                              ...p,
                              values: p.values.map((vv, ii) => {
                                if (ii !== index || vv.type !== 'picker_advanced') return vv;
                                const vva = vv as PickerAdvancedValueState;
                                const nextRows = vva.config.rows.map((rr, rri) => {
                                  if (rri !== ri) return rr;
                                  return {
                                    ...rr,
                                    extras: { ...(rr.extras ?? {}), [extraKey]: val },
                                  };
                                });
                                return { ...vva, config: { ...vva.config, rows: nextRows } };
                              }),
                            }));
                          }}
                        />

                        {ve?.config?.rows && <p className="mt-2 text-sm text-red-600">{ve.config.rows}</p>}
                      </div>
                    </div>
                  ) : null
                }
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 py-4">
          <button
            type="button"
            onClick={() => addValue('picker_advanced')}
            className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
          >
            <PlusIcon className="h-5 w-5 shrink-0" />
            {t('forms:items.picker.addPickerAdvanced')}
          </button>
          <button
            type="button"
            onClick={() => addValue('picker_simple')}
            className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
          >
            <PlusIcon className="h-5 w-5 shrink-0" />
            {t('forms:items.picker.addPickerSimple')}
          </button>
          <button
            type="button"
            onClick={() => addValue('note')}
            className="hover:border-brand-300 hover:text-brand-600 dark:hover:border-brand-500 dark:hover:text-brand-400 flex items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50/50 px-5 py-3 text-xs font-bold tracking-wider text-gray-600 uppercase shadow-sm transition-all hover:bg-white active:scale-95 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
          >
            <PlusIcon className="h-5 w-5 shrink-0" />
            {t('forms:items.picker.addNote')}
          </button>
        </div>
      </div>

      <div className="mt-10 flex items-center justify-end gap-3 border-t border-gray-100 dark:border-gray-800">
        <div className="flex gap-3 p-5 lg:p-6">
          <Button
            variant="outline"
            type="button"
            size="sm"
            onClick={() => {
              setForm(mode === 'edit' && initialData ? mapItemToState(initialData) : EMPTY_STATE);
              setErrors({});
              setDrafts({});
            }}
          >
            {t('reset')}
          </Button>

          <Button variant="primary" type="submit" size="sm">
            {mode === 'create' ? t('forms:items.buttons.add') : t('forms:items.buttons.edit')}
          </Button>
        </div>
      </div>
    </Form>
  );
}

