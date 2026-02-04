import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TrashBinIcon, PlusIcon, FolderIcon, MenuIcon } from '@fe/app/icons';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import {
  ChildItemState,
  ChildItemType,
  PickerValueType,
  ChildError,
  ItemValueState,
  PickerConfig,
  PickerRow,
  PickerExtra,
  PickerExtraType,
  PickerNumberDraft,
  PickerChildValueState,
} from '../ItemFatherForm.types';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { EyeScope } from '@eyesup/contracts';

// Helpers picker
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
  return s.join('|');
}

interface ChildItemCardProps {
  id: string;
  index: number;
  child: ChildItemState;
  onChangeLabel: (v: string) => void;
  onChangeType: (v: ChildItemType) => void;
  onChangeEyeScope: (v: EyeScope) => void;
  onRemove: () => void;
  onAddValue: (type?: string) => void;
  onRemoveValue: (vi: number) => void;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  errors?: ChildError;
}

export function ChildItemCard({
  id,
  index,
  child,
  onChangeLabel,
  onChangeType,
  onChangeEyeScope,
  onRemove,
  onAddValue,
  onRemoveValue,
  onUpdateValue,
  errors,
}: ChildItemCardProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data: { type: 'child', index },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  const inputClasses =
    'dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="group rounded-2xl border border-gray-200 bg-gray-50/50 p-5 transition-all dark:border-gray-800 dark:bg-white/2"
    >
      {/* Header / Child Info */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          {/* Drag Handle for Child Card */}
          <div
            {...attributes}
            {...listeners}
            className="hover:text-brand-600 flex h-8 w-8 cursor-grab items-center justify-center rounded text-gray-700 active:cursor-grabbing"
            title={t('forms:items.common.dragToReorder')}
          >
            <MenuIcon className="h-6 w-6" />
          </div>
          <div className="bg-brand-500/10 text-brand-500 flex h-10 w-10 items-center justify-center rounded-xl">
            <FolderIcon className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
              Item # {index + 1}
            </span>
            <h4 className="text-sm font-bold text-gray-800 dark:text-white/90">
              {child.label || 'Nuovo Item'}
            </h4>
          </div>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-500 transition-all hover:bg-red-500 hover:text-white dark:border-red-900/30 dark:bg-red-500/10"
        >
          <TrashBinIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('label')}
          </Label>
          <input
            className={inputClasses}
            value={child.label}
            onChange={(e) => onChangeLabel(e.target.value)}
            placeholder="Es. FAMILIARE"
          />
          {errors?.label && <p className="mt-1 text-xs text-red-500">{errors.label}</p>}
        </div>
        <div className="md:col-span-4">
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('type')}
          </Label>
          <Select
            options={[
              { value: 'list', label: 'Lista' },
              { value: 'text', label: 'Testo' },
              { value: 'input', label: 'Input' },
              { value: 'picker', label: 'Picker' },
            ]}
            defaultValue={child.type}
            onChange={(v) => onChangeType(v as ChildItemType)}
            className="w-full"
          />
        </div>
        <div className="md:col-span-3">
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('eyeScope')}
          </Label>
          <Select
            options={[
              { value: 'single', label: t('forms:items.common.separateEyes') },
              { value: 'double', label: t('forms:items.common.bothEyes') },
            ]}
            defaultValue={child.eyeScope}
            onChange={(v) => onChangeEyeScope(v as EyeScope)}
            className="w-full"
          />
        </div>
      </div>

      {/* Values Section - dinamica in base al tipo */}
      {child.type === 'list' && (
        <ListValuesSection
          child={child}
          onAddValue={onAddValue}
          onRemoveValue={onRemoveValue}
          onUpdateValue={onUpdateValue}
          errors={errors}
        />
      )}

      {child.type === 'text' && (
        <TextValuesSection
          child={child}
          onAddValue={onAddValue}
          onRemoveValue={onRemoveValue}
          onUpdateValue={onUpdateValue}
          errors={errors}
        />
      )}

      {child.type === 'input' && (
        <InputValuesSection
          child={child}
          onAddValue={onAddValue}
          onRemoveValue={onRemoveValue}
          onUpdateValue={onUpdateValue}
          errors={errors}
        />
      )}

      {child.type === 'picker' && (
        <PickerValuesSection
          child={child}
          childIndex={index}
          onAddValue={onAddValue}
          onRemoveValue={onRemoveValue}
          onUpdateValue={onUpdateValue}
          errors={errors}
        />
      )}
    </div>
  );
}

// ========== LIST VALUES SECTION ==========

interface ListValuesSectionProps {
  child: ChildItemState;
  onAddValue: (type?: string) => void;
  onRemoveValue: (vi: number) => void;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  errors?: ChildError;
}

function ListValuesSection({ child, onAddValue, onRemoveValue, onUpdateValue, errors }: ListValuesSectionProps) {
  const { t } = useTranslation();
  const inputClasses =
    'dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
        <h5 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          {t('forms:items.father.values')}
        </h5>
        <button
          type="button"
          onClick={() => onAddValue('checkbutton')}
          className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
        >
          <PlusIcon className="h-4 w-4" />
          {t('forms:items.father.addValue')}
        </button>
      </div>

      <div className="space-y-3">
        <SortableContext items={child.values.map((v) => v.dndId)} strategy={verticalListSortingStrategy}>
          {child.values.map((val, vi) => (
            <SortableValueRow
              key={val.dndId}
              id={val.dndId}
              val={val}
              vi={vi}
              onUpdateValue={onUpdateValue}
              onRemoveValue={onRemoveValue}
              error={errors?.values?.[vi]}
              valueTypes={[
                { value: 'checkbutton', label: 'Check' },
                { value: 'checkbutton_year', label: 'Check + Anno' },
                { value: 'checkbutton_text', label: 'Check + Testo' },
                { value: 'note', label: 'Nota' },
              ]}
              inputClasses={inputClasses}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

// ========== TEXT VALUES SECTION ==========

interface TextValuesSectionProps {
  child: ChildItemState;
  onAddValue: (type?: string) => void;
  onRemoveValue: (vi: number) => void;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  errors?: ChildError;
}

function TextValuesSection({ child, onAddValue, onRemoveValue, onUpdateValue, errors }: TextValuesSectionProps) {
  const { t } = useTranslation();
  const inputClasses =
    'dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
        <h5 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          {t('forms:items.father.values')}
        </h5>
        <button
          type="button"
          onClick={() => onAddValue('text')}
          className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
        >
          <PlusIcon className="h-4 w-4" />
          {t('forms:items.father.addValue')}
        </button>
      </div>

      <div className="space-y-3">
        <SortableContext items={child.values.map((v) => v.dndId)} strategy={verticalListSortingStrategy}>
          {child.values.map((val, vi) => (
            <SortableValueRow
              key={val.dndId}
              id={val.dndId}
              val={val}
              vi={vi}
              onUpdateValue={onUpdateValue}
              onRemoveValue={onRemoveValue}
              error={errors?.values?.[vi]}
              inputClasses={inputClasses}
              hideTypeSelect={true}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

// ========== INPUT VALUES SECTION ==========

interface InputValuesSectionProps {
  child: ChildItemState;
  onAddValue: (type?: string) => void;
  onRemoveValue: (vi: number) => void;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  errors?: ChildError;
}

function InputValuesSection({ child, onAddValue, onRemoveValue, onUpdateValue, errors }: InputValuesSectionProps) {
  const { t } = useTranslation();
  const inputClasses =
    'dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
        <h5 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          {t('forms:items.father.values')}
        </h5>
        <button
          type="button"
          onClick={() => onAddValue('float')}
          className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
        >
          <PlusIcon className="h-4 w-4" />
          {t('forms:items.father.addValue')}
        </button>
      </div>

      <div className="space-y-3">
        <SortableContext items={child.values.map((v) => v.dndId)} strategy={verticalListSortingStrategy}>
          {child.values.map((val, vi) => (
            <SortableValueRow
              key={val.dndId}
              id={val.dndId}
              val={val}
              vi={vi}
              onUpdateValue={onUpdateValue}
              onRemoveValue={onRemoveValue}
              error={errors?.values?.[vi]}
              valueTypes={[
                { value: 'float', label: 'Float' },
                { value: 'float(2,2)', label: 'Float (2,2)' },
                { value: 'integer(3)', label: 'Integer (3)' },
                { value: 'picker', label: 'Picker' },
                { value: 'note', label: 'Nota' },
              ]}
              inputClasses={inputClasses}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}

// ========== PICKER VALUES SECTION ==========

interface PickerValuesSectionProps {
  child: ChildItemState;
  childIndex: number;
  onAddValue: (type?: string) => void;
  onRemoveValue: (vi: number) => void;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  errors?: ChildError;
}

function PickerValuesSection({
  child,
  childIndex,
  onAddValue,
  onRemoveValue,
  onUpdateValue,
  errors
}: PickerValuesSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2 dark:border-gray-800">
        <h5 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
          {t('forms:items.father.values')}
        </h5>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onAddValue('picker_simple')}
            className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
          >
            <PlusIcon className="h-4 w-4" />
            {t('simple')}
          </button>
          <button
            type="button"
            onClick={() => onAddValue('picker_advanced')}
            className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
          >
            <PlusIcon className="h-4 w-4" />
            {t('advanced')}
          </button>
          <button
            type="button"
            onClick={() => onAddValue('note')}
            className="text-brand-500 flex items-center gap-1 text-xs font-bold uppercase transition-all hover:translate-x-1"
          >
            <PlusIcon className="h-4 w-4" />
            {t('note')}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {child.values.map((val, vi) => (
          <PickerValueCard
            key={val.dndId}
            val={val as PickerChildValueState}
            vi={vi}
            childIndex={childIndex}
            onUpdateValue={onUpdateValue}
            onRemoveValue={onRemoveValue}
            error={errors?.values?.[vi]}
          />
        ))}
      </div>
    </div>
  );
}

// ========== PICKER VALUE CARD ==========

interface PickerValueCardProps {
  val: PickerChildValueState;
  vi: number;
  childIndex: number;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  onRemoveValue: (vi: number) => void;
  error?: { label?: string; type?: string; config?: Record<string, string> };
}

function PickerValueCard({ val, vi, childIndex, onUpdateValue, onRemoveValue, error }: PickerValueCardProps) {
  const { t } = useTranslation();
  const inputClasses =
    'dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  const [drafts, setDrafts] = useState<Record<number, PickerNumberDraft>>({});

  const getDraft = (index: number, cfg: { min: number; max: number; interval: number }) => {
    return drafts[index] ?? {
      min: String(cfg.min),
      max: String(cfg.max),
      interval: String(cfg.interval),
    };
  };

  const handleTypeChange = (newType: PickerValueType) => {
    if (newType === val.type) return;

    if (newType === 'note') {
      onUpdateValue(vi, { type: 'note', label: val.label } as any);
    } else if (newType === 'picker_simple') {
      const cfg = val.type === 'picker_advanced' ? val.config : { min: 0, max: 1, interval: 0.1 };
      onUpdateValue(vi, {
        type: 'picker_simple',
        label: val.label,
        min: cfg.min,
        max: cfg.max,
        interval: cfg.interval,
      } as any);
    } else if (newType === 'picker_advanced') {
      const cfg = val.type === 'picker_simple'
        ? { ...emptyPickerConfig(), min: val.min, max: val.max, interval: val.interval }
        : emptyPickerConfig();
      onUpdateValue(vi, {
        type: 'picker_advanced',
        label: val.label,
        config: cfg,
      } as any);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-white/5">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-semibold text-gray-600">Valore #{vi + 1}</span>
        <button
          type="button"
          onClick={() => onRemoveValue(vi)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition-all hover:bg-red-50 hover:text-red-500"
        >
          <TrashBinIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-12">
        <div className="md:col-span-8">
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('label')}
          </Label>
          <input
            className={inputClasses}
            value={val.type === 'picker_advanced' ? createPickerLabel(val.config.columns) : val.label}
            disabled={val.type === 'picker_advanced'}
            onChange={(e) => onUpdateValue(vi, { label: e.target.value })}
            placeholder={t('forms:items.picker.placeholderValue')}
          />
          {error?.label && <p className="mt-1 text-xs text-red-500">{error.label}</p>}
        </div>
        <div className="md:col-span-4">
          <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
            {t('type')}
          </Label>
          <Select
            options={[
              { value: 'picker_simple', label: t('forms:items.picker.types.simple') },
              { value: 'picker_advanced', label: t('forms:items.picker.types.advanced') },
              { value: 'note', label: t('forms:items.picker.types.note') },
            ]}
            defaultValue={val.type}
            onChange={(v) => handleTypeChange(v as PickerValueType)}
            className="w-full"
          />
        </div>
      </div>

      {/* Picker Simple Config */}
      {val.type === 'picker_simple' && (
        <PickerSimpleConfig
          val={val}
          vi={vi}
          draft={getDraft(vi, val)}
          setDrafts={setDrafts}
          onUpdateValue={onUpdateValue}
        />
      )}

      {/* Picker Advanced Config */}
      {val.type === 'picker_advanced' && (
        <PickerAdvancedConfig
          val={val}
          vi={vi}
          draft={getDraft(vi, val.config)}
          setDrafts={setDrafts}
          onUpdateValue={onUpdateValue}
          error={error}
        />
      )}
    </div>
  );
}

// ========== PICKER SIMPLE CONFIG ==========

interface PickerSimpleConfigProps {
  val: { min: number; max: number; interval: number };
  vi: number;
  draft: PickerNumberDraft;
  setDrafts: React.Dispatch<React.SetStateAction<Record<number, PickerNumberDraft>>>;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
}

function PickerSimpleConfig({ val, vi, draft, setDrafts, onUpdateValue }: PickerSimpleConfigProps) {
  const { t } = useTranslation();
  const inputClasses =
    'dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  return (
    <div className="mt-4 rounded-lg border bg-gray-50 p-4 dark:bg-white/5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('min')}</Label>
          <input
            className={inputClasses}
            value={draft.min}
            onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, min: e.target.value } }))}
            onBlur={() => {
              const min = normalizeNumber(draft.min);
              onUpdateValue(vi, { min } as any);
              setDrafts((p) => ({ ...p, [vi]: { ...draft, min: String(min) } }));
            }}
          />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('max')}</Label>
          <input
            className={inputClasses}
            value={draft.max}
            onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, max: e.target.value } }))}
            onBlur={() => {
              const max = normalizeNumber(draft.max);
              onUpdateValue(vi, { max } as any);
              setDrafts((p) => ({ ...p, [vi]: { ...draft, max: String(max) } }));
            }}
          />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('interval')}</Label>
          <input
            className={inputClasses}
            value={draft.interval}
            onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, interval: e.target.value } }))}
            onBlur={() => {
              const parsed = normalizeNumber(draft.interval);
              const interval = Math.max(0.0001, parsed || 0.1);
              onUpdateValue(vi, { interval } as any);
              setDrafts((p) => ({ ...p, [vi]: { ...draft, interval: String(interval) } }));
            }}
          />
        </div>
      </div>
    </div>
  );
}

// ========== PICKER ADVANCED CONFIG ==========

interface PickerAdvancedConfigProps {
  val: { config: PickerConfig };
  vi: number;
  draft: PickerNumberDraft;
  setDrafts: React.Dispatch<React.SetStateAction<Record<number, PickerNumberDraft>>>;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  error?: { config?: Record<string, string> };
}

function PickerAdvancedConfig({ val, vi, draft, setDrafts, onUpdateValue, error }: PickerAdvancedConfigProps) {
  const { t } = useTranslation();
  const config = val.config;
  const inputClasses =
    'dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30';

  const updateConfig = (patch: Partial<PickerConfig>) => {
    onUpdateValue(vi, { config: { ...config, ...patch } } as any);
  };

  const regenRows = (min: number, max: number, interval: number) => {
    const keys = buildKeys(min, max, interval);
    const oldByKey = new Map(config.rows.map((r) => [r.key, r]));
    const nextRows: PickerRow[] = keys.map((k) => {
      const old = oldByKey.get(k);
      const cols = old?.cols ? [...old.cols] : [];
      while (cols.length < config.columns.length) cols.push('');
      cols[0] = k;
      return { key: k, cols: cols.slice(0, 4), extras: old?.extras ?? {} };
    });
    updateConfig({ rows: nextRows });
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Min/Max/Interval */}
      <div className="rounded-lg border bg-gray-50 p-4 dark:bg-white/5">
        <div className="mb-3 text-xs font-semibold text-gray-400 uppercase">
          {t('forms:items.common.configLabel')}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('min')}</Label>
            <input
              className={inputClasses}
              value={draft.min}
              onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, min: e.target.value } }))}
              onBlur={() => {
                const min = normalizeNumber(draft.min);
                updateConfig({ min });
                setDrafts((p) => ({ ...p, [vi]: { ...draft, min: String(min) } }));
                regenRows(min, config.max, config.interval);
              }}
            />
          </div>
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('max')}</Label>
            <input
              className={inputClasses}
              value={draft.max}
              onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, max: e.target.value } }))}
              onBlur={() => {
                const max = normalizeNumber(draft.max);
                updateConfig({ max });
                setDrafts((p) => ({ ...p, [vi]: { ...draft, max: String(max) } }));
                regenRows(config.min, max, config.interval);
              }}
            />
          </div>
          <div>
            <Label className="mb-1.5 block text-xs font-medium text-gray-500">{t('interval')}</Label>
            <input
              className={inputClasses}
              value={draft.interval}
              onChange={(e) => setDrafts((p) => ({ ...p, [vi]: { ...draft, interval: e.target.value } }))}
              onBlur={() => {
                const parsed = normalizeNumber(draft.interval);
                const interval = Math.max(0.0001, parsed || 0.1);
                updateConfig({ interval });
                setDrafts((p) => ({ ...p, [vi]: { ...draft, interval: String(interval) } }));
                regenRows(config.min, config.max, interval);
              }}
            />
          </div>
        </div>
      </div>

      {/* Columns */}
      <div className="rounded-lg border bg-gray-50 p-4 dark:bg-white/5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">{t('columns')}</span>
            <span className="text-[10px] text-gray-400">{t('max')} 4</span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={config.columns.length >= 4}
              onClick={() => {
                const nextColumns = [...config.columns, `Colonna ${config.columns.length + 1}`];
                const nextRows = config.rows.map((r) => ({ ...r, cols: [...r.cols, ''] }));
                updateConfig({ columns: nextColumns, rows: nextRows });
              }}
              className="text-brand-500 text-xs font-bold disabled:opacity-30"
            >
              + {t('add')}
            </button>
            <button
              type="button"
              disabled={config.columns.length <= 1}
              onClick={() => {
                const nextColumns = config.columns.slice(0, -1);
                const nextRows = config.rows.map((r) => ({ ...r, cols: r.cols.slice(0, -1) }));
                updateConfig({ columns: nextColumns, rows: nextRows });
              }}
              className="text-xs font-bold text-red-500 disabled:opacity-30"
            >
              - {t('remove')}
            </button>
          </div>
        </div>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${config.columns.length}, 1fr)` }}>
          {config.columns.map((col, ci) => (
            <input
              key={ci}
              className={inputClasses}
              value={col}
              onChange={(e) => {
                const nextColumns = [...config.columns];
                nextColumns[ci] = e.target.value;
                updateConfig({ columns: nextColumns });
              }}
              placeholder={`Colonna ${ci + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Extras */}
      <div className="rounded-lg border bg-gray-50 p-4 dark:bg-white/5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
              {t('forms:items.picker.extraFields')}
            </span>
            <span className="text-[10px] text-gray-400">
              ({t('optional')}, {t('max')} 2)
            </span>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={config.extras.length >= 2}
              onClick={() => {
                const nextKey = config.extras.length === 0 ? 'extra1' : 'extra2';
                const nextExtras: PickerExtra[] = [
                  ...config.extras,
                  {
                    key: nextKey as 'extra1' | 'extra2',
                    label: `Extra ${config.extras.length + 1}`,
                    type: 'string',
                  },
                ];
                updateConfig({ extras: nextExtras });
              }}
              className="text-brand-500 text-xs font-bold disabled:opacity-30"
            >
              + {t('add')}
            </button>
            <button
              type="button"
              disabled={config.extras.length === 0}
              onClick={() => {
                const nextExtras = config.extras.slice(0, -1);
                updateConfig({ extras: nextExtras });
              }}
              className="text-xs font-bold text-red-500 disabled:opacity-30"
            >
              - {t('remove')}
            </button>
          </div>
        </div>
        {config.extras.length > 0 && (
          <div className="space-y-2">
            {config.extras.map((ex, ei) => (
              <div key={ex.key} className="grid grid-cols-2 gap-2">
                <input
                  className={inputClasses}
                  value={ex.label}
                  onChange={(e) => {
                    const nextExtras = [...config.extras];
                    nextExtras[ei] = { ...ex, label: e.target.value };
                    updateConfig({ extras: nextExtras });
                  }}
                  placeholder="Label extra"
                />
                <Select
                  options={[
                    { value: 'string', label: t('text') },
                    { value: 'number', label: t('number') },
                  ]}
                  defaultValue={ex.type}
                  onChange={(v) => {
                    const nextExtras = [...config.extras];
                    nextExtras[ei] = { ...ex, type: v as PickerExtraType };
                    updateConfig({ extras: nextExtras });
                  }}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rows Table */}
      <div className="rounded-lg border bg-gray-50 p-4 dark:bg-white/5">
        <div className="mb-3 text-xs font-semibold text-gray-400 uppercase">{t('rows')}</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="px-2 py-1 text-left text-xs text-gray-500">Key</th>
                {config.columns.map((col, ci) => (
                  <th key={ci} className="px-2 py-1 text-left text-xs text-gray-500">
                    {col}
                  </th>
                ))}
                {config.extras.map((ex) => (
                  <th key={ex.key} className="px-2 py-1 text-left text-xs text-gray-500">
                    {ex.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {config.rows.map((row, ri) => (
                <tr key={row.key} className="border-b border-gray-100">
                  <td className="px-2 py-1 font-mono text-xs text-gray-600">{row.key}</td>
                  {config.columns.map((_, ci) => (
                    <td key={ci} className="px-2 py-1">
                      <input
                        className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                        value={row.cols[ci] ?? ''}
                        disabled={ci === 0}
                        onChange={(e) => {
                          const nextRows = [...config.rows];
                          const nextCols = [...row.cols];
                          nextCols[ci] = e.target.value;
                          nextRows[ri] = { ...row, cols: nextCols };
                          updateConfig({ rows: nextRows });
                        }}
                      />
                    </td>
                  ))}
                  {config.extras.map((ex) => (
                    <td key={ex.key} className="px-2 py-1">
                      <input
                        className="w-full rounded border border-gray-200 px-2 py-1 text-xs"
                        value={row.extras?.[ex.key] ?? ''}
                        onChange={(e) => {
                          const nextRows = [...config.rows];
                          const newValue =
                            ex.type === 'number' ? normalizeNumber(e.target.value) : e.target.value;
                          nextRows[ri] = {
                            ...row,
                            extras: { ...row.extras, [ex.key]: newValue },
                          };
                          updateConfig({ rows: nextRows });
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error?.config?.rows && <p className="mt-2 text-xs text-red-500">{error.config.rows}</p>}
      </div>
    </div>
  );
}

// ========== SORTABLE VALUE ROW (per List, Text, Input) ==========

interface SortableValueRowProps {
  id: string;
  val: ItemValueState;
  vi: number;
  onUpdateValue: (vi: number, patch: Partial<ItemValueState>) => void;
  onRemoveValue: (vi: number) => void;
  error?: { label?: string; type?: string };
  valueTypes?: { value: string; label: string }[];
  inputClasses: string;
  hideTypeSelect?: boolean;
}

function SortableValueRow({
  id,
  val,
  vi,
  onUpdateValue,
  onRemoveValue,
  error,
  valueTypes,
  inputClasses,
  hideTypeSelect,
}: SortableValueRowProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data: { type: 'value', index: vi },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="animate-in fade-in slide-in-from-top-1 flex items-end gap-4 duration-200"
    >
      <div
        {...attributes}
        {...listeners}
        className="hover:text-brand-600 mb-2 flex h-8 w-8 cursor-grab items-center justify-center rounded text-gray-400 active:cursor-grabbing"
        title={t('forms:items.common.dragToReorder')}
      >
        <MenuIcon className="h-5 w-5" />
      </div>
      <div className={hideTypeSelect ? 'flex-1' : 'flex-1'}>
        <input
          className={inputClasses}
          value={val.label}
          onChange={(e) => onUpdateValue(vi, { label: e.target.value })}
          placeholder="Etichetta Valore"
        />
        {error?.label && <p className="mt-1 text-xs text-red-500">{error.label}</p>}
      </div>
      {!hideTypeSelect && valueTypes && (
        <div className="w-48">
          <Select
            options={valueTypes}
            defaultValue={val.type}
            onChange={(v) => onUpdateValue(vi, { type: v } as any)}
            className="w-full"
          />
        </div>
      )}
      <button
        type="button"
        onClick={() => onRemoveValue(vi)}
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 text-gray-400 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-500 dark:border-gray-800 dark:hover:bg-red-500/10"
      >
        <TrashBinIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
