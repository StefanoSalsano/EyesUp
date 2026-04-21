import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { TrashBinIcon, MenuIcon } from '@fe/app/icons';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import Switch from '@fe/app/components/form/switch/Switch';
import { useTranslation } from 'react-i18next';
import { PickerSimpleSection } from '../picker/components/PickerSimpleSection';

interface SortableValueCardProps {
  id: string;
  index: number;
  value: {
    label: string;
    type: string;
    min?: number;
    max?: number;
    interval?: number;
    isPersistent?: boolean;
    isRequired?: boolean;
    icd10?: string;
  };
  error?: { label?: string; type?: string };
  removeValue: (index: number) => void;
  updateValue: (index: number, patch: Record<string, unknown>) => void;
  disabledRemove: boolean;
  valueTypes?: { value: string; label: string }[];
  placeholderLabel?: string;
}

export function SortableValueCard({
  id,
  index,
  value,
  error,
  removeValue,
  updateValue,
  disabledRemove,
  valueTypes,
  placeholderLabel,
}: SortableValueCardProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.5 : 1,
  };

  const hasTypeSelect = valueTypes && valueTypes.length > 0;
  const showIcd10 = value.type === 'checkbutton' || value.type === 'checkbutton_year';

  function normalizeNumber(v: unknown) {
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const x = Number(v.replace(',', '.'));
      return Number.isFinite(x) ? x : 0;
    }
    return 0;
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative rounded-2xl border border-gray-100 bg-white shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-white/5"
    >
      <div className="bg-brand-200 rounded-t-2xl border-b border-gray-200 p-5 pb-0 dark:border-gray-800">
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-3">
            {/* Drag Handle */}
            <div
              {...attributes}
              {...listeners}
              className="hover:text-brand-600 flex h-8 w-8 cursor-grab items-center justify-center rounded text-gray-700 active:cursor-grabbing"
              title={t('forms:items.common.dragToReorder')}
            >
              <MenuIcon className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('forms:items.common.valueIndex', { index: index + 1 })}
            </h4>
          </div>
          <button
            type="button"
            onClick={() => removeValue(index)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-black bg-gray-50 text-black transition-colors enabled:hover:border-red-100 enabled:hover:bg-red-50 enabled:hover:text-red-500 disabled:opacity-30 dark:border-gray-700 enabled:dark:hover:bg-red-500/10"
            disabled={disabledRemove}
            title={t('remove')}
          >
            <TrashBinIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="p-5">
        <div className="grid gap-6 md:grid-cols-12">
          <div
            className={
              showIcd10
                ? hasTypeSelect
                  ? 'md:col-span-5 lg:col-span-6'
                  : 'md:col-span-9 lg:col-span-9'
                : hasTypeSelect
                  ? 'md:col-span-8 lg:col-span-9'
                  : 'md:col-span-12 lg:col-span-12'
            }
          >
            <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
              {t('label')}
            </Label>
            <input
              className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={value.label}
              onChange={(e) => updateValue(index, { label: e.target.value })}
              placeholder={placeholderLabel || t('forms:items.list.placeholderValue')}
            />
            {error?.label && <p className="text-sm text-red-600">{error.label}</p>}
          </div>

          {showIcd10 && (
            <div className={hasTypeSelect ? 'md:col-span-3 lg:col-span-3' : 'md:col-span-3 lg:col-span-3'}>
              <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                ICD-10
              </Label>
              <input
                className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
                value={value.icd10 || ''}
                onChange={(e) => updateValue(index, { icd10: e.target.value })}
                placeholder="E11.9"
              />
            </div>
          )}

          {hasTypeSelect && (
            <div className="md:col-span-4 lg:col-span-3">
              <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
                {t('type')}
              </Label>
              <Select
                options={valueTypes}
                defaultValue={value.type}
                placeholder={t('select')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
                onChange={(e) => updateValue(index, { type: e })}
              />
              {error?.type && <p className="text-sm text-red-600">{error.type}</p>}
            </div>
          )}
        </div>

        {value.type === 'picker' && (
          <div className="mt-6 border-t border-gray-100 pt-5 dark:border-gray-800">
            <PickerSimpleSection
              min={value.min ?? 0}
              max={value.max ?? 1}
              interval={value.interval ?? 0.1}
              onChange={(patch) => updateValue(index, patch)}
              normalizeNumber={normalizeNumber}
            />
          </div>
        )}

        <div className="mt-6 flex items-center gap-8 border-t border-gray-100 pt-5 dark:border-gray-800">
          <div className="flex">
            <Switch
              label={t('forms:items.common.isPersistent')}
              defaultChecked={!!value.isPersistent}
              onChange={(checked) => updateValue(index, { isPersistent: checked })}
            />
          </div>
          <div className="flex">
            <Switch
              label={t('forms:items.common.isRequired')}
              defaultChecked={!!value.isRequired}
              onChange={(checked) => updateValue(index, { isRequired: checked })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
