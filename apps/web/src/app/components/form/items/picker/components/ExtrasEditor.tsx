import React from 'react';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashBinIcon } from '@fe/app/icons';

type ExtraType = 'string' | 'number';

type PickerExtra = {
  key: 'extra1' | 'extra2';
  label: string;
  type: ExtraType;
};

type ExtrasEditorProps = {
  extras: PickerExtra[];
  bcvaLocked?: boolean;

  onAdd: () => void;
  onRemove: () => void;
  onChangeLabel: (index: number, value: string) => void;
  onChangeType: (index: number, type: ExtraType) => void;
};

export function ExtrasEditor({
  extras,
  bcvaLocked,
  onAdd,
  onRemove,
  onChangeLabel,
  onChangeType,
}: ExtrasEditorProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/5">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
            {t('forms:items.picker.extraFields')}
          </span>
          <span className="text-[10px] text-gray-400">
            ({t('optional')}, {t('max')} 2)
          </span>
        </div>

        {!bcvaLocked && (
          <div className="flex gap-2">
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-all hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
              disabled={extras.length >= 2}
              onClick={onAdd}
            >
              <PlusIcon className="h-5 w-5 shrink-0" />
              {t('forms:items.picker.addExtraFields')}
            </button>

            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-red-500 transition-all hover:bg-red-50 disabled:opacity-30 dark:border-gray-700 dark:bg-white/5 dark:text-red-400"
              disabled={extras.length === 0}
              onClick={onRemove}
            >
              <TrashBinIcon className="h-5 w-5 shrink-0" />
              {t('forms:items.picker.removeExtraFields')}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {extras.map((ex, ei) => (
          <div
            key={ex.key}
            className="relative rounded-xl border border-gray-100 bg-gray-50/50 p-4 dark:border-gray-800 dark:bg-white/3"
          >
            <div className="mb-3 text-[10px] font-bold tracking-wider text-gray-400 uppercase">{`${t('extra')} ${ei + 1}`}</div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label className="block text-xs font-medium text-gray-500">{t('label')}</Label>
                <input
                  className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-10 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden disabled:bg-gray-50/50 disabled:text-gray-400 dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
                  value={ex.label}
                  disabled={bcvaLocked}
                  placeholder={t('forms:items.picker.placeholderExtra')}
                  onChange={(e) => onChangeLabel(ei, e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="block text-xs font-medium text-gray-500">{t('type')}</Label>
                <Select
                  options={[
                    { value: 'string', label: t('forms:items.picker.extraTypes.string') },
                    { value: 'number', label: t('forms:items.picker.extraTypes.number') },
                  ]}
                  defaultValue={ex.type}
                  placeholder={t('select')}
                  className="w-full"
                  onChange={(e) => onChangeType(ei, e as ExtraType)}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
