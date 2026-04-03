import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useTranslation } from 'react-i18next';
import { MenuIcon, TrashBinIcon } from '@fe/app/icons';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import Switch from '@fe/app/components/form/switch/Switch';
import { PickerValueType } from '../ItemPickerForm.types';

type SortablePickerValueCardProps = {
  id: string;
  index: number;
  valueLabel: string;
  type: PickerValueType;
  isAdvanced: boolean;
  isSimple: boolean;

  labelError?: string;
  typeError?: string;

  computedLabelForAdvanced?: string;

  onChangeLabel: (v: string) => void;
  onChangeType: (next: PickerValueType) => void;
  onChangeIsPersistent: (v: boolean) => void;
  onChangeIsRequired: (v: boolean) => void;
  onRemove: () => void;
  
  isPersistent: boolean;
  isRequired: boolean;

  disableRemove: boolean;

  simpleSection?: React.ReactNode;
  advancedSection?: React.ReactNode;
};

export function SortablePickerValueCard({
  id,
  index,
  valueLabel,
  type,
  isAdvanced,
  isSimple,
  labelError,
  typeError,
  computedLabelForAdvanced,
  onChangeLabel,
  onChangeType,
  onChangeIsPersistent,
  onChangeIsRequired,
  onRemove,
  disableRemove,
  isPersistent,
  isRequired,
  simpleSection,
  advancedSection,
}: SortablePickerValueCardProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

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
              title={t('dragToReorder')}
            >
              <MenuIcon className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {t('forms:items.common.valueIndex', { index: index + 1 })}
            </h4>
          </div>
          <button
            type="button"
            onClick={onRemove}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-black bg-gray-50 text-black transition-colors enabled:hover:border-red-100 enabled:hover:bg-red-50 enabled:hover:text-red-500 disabled:opacity-30 dark:border-gray-700 enabled:dark:hover:bg-red-500/10"
            disabled={disableRemove}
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
              className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden disabled:border-gray-100 disabled:bg-gray-50 disabled:text-gray-400 dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
              value={isAdvanced ? (computedLabelForAdvanced ?? '') : valueLabel}
              disabled={isAdvanced}
              onChange={(e) => onChangeLabel(e.target.value)}
              placeholder={t('forms:items.picker.placeholderValue')}
            />
            {labelError && <p className="mt-1 text-xs text-red-500">{labelError}</p>}
          </div>

          <div className="md:col-span-4 lg:col-span-3">
            <Label className="mb-1.5 block text-xs font-medium tracking-wider text-gray-500 uppercase">
              {t('type')}
            </Label>
            <Select
              options={[
                { value: 'picker_simple', label: t('forms:items.picker.types.simple') },
                { value: 'picker_advanced', label: t('forms:items.picker.types.advanced') },
                { value: 'note', label: t('forms:items.picker.types.note') },
              ]}
              defaultValue={type}
              placeholder={t('select')}
              className="w-full"
              onChange={(e) => onChangeType(e as PickerValueType)}
            />
            {typeError && <p className="mt-1 text-xs text-red-500">{typeError}</p>}
          </div>
        </div>

        <div className="mt-4">
          {isSimple && <div>{simpleSection}</div>}
          {isAdvanced && <div>{advancedSection}</div>}
        </div>

        <div className="mt-6 flex items-center gap-8 border-t border-gray-100 pt-5 dark:border-gray-800">
          <div className="flex">
            <Switch
              label={t('forms:items.common.isPersistent')}
              defaultChecked={isPersistent}
              onChange={onChangeIsPersistent}
            />
          </div>
          <div className="flex">
            <Switch
              label={t('forms:items.common.isRequired')}
              defaultChecked={isRequired}
              onChange={onChangeIsRequired}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
