import React from 'react';
import Label from '@fe/app/components/form/Label';
import { useTranslation } from 'react-i18next';
import { PlusIcon, TrashBinIcon } from '@fe/app/icons';

type ColumnsEditorProps = {
  columns: string[];
  maxColumns?: number;

  onAdd: () => void;
  onRemove: () => void;
  onChangeLabel: (index: number, value: string) => void;

  error?: string;
};

export function ColumnsEditor({
  columns,
  maxColumns = 4,
  onAdd,
  onRemove,
  onChangeLabel,
  error,
}: ColumnsEditorProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-white/5">
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">
            {t('columns')}
          </span>
          <span className="text-[10px] text-gray-400">
            ({t('max')} {maxColumns})
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-black-600 transition-all hover:bg-gray-50 disabled:opacity-30 dark:border-gray-700 dark:bg-white/5 dark:text-gray-400"
            disabled={columns.length >= maxColumns}
            onClick={onAdd}
          >
            <PlusIcon className="h-5 w-5 shrink-0" />
            {t('forms:items.picker.addCol')}
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-red-500 transition-all hover:bg-red-50 disabled:opacity-30 dark:border-gray-700 dark:bg-white/5 dark:text-red-400"
            disabled={columns.length <= 1}
            onClick={onRemove}
          >
            <TrashBinIcon className="h-5 w-5 shrink-0" />
            {t('forms:items.picker.removeCol')}
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {columns.map((c, ci) => (
          <div key={ci} className="flex flex-col gap-1.5">
            <Label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400">
              {t('column')} {ci + 1}
            </Label>
            <input
              className="dark:bg-dark-900 focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-10 w-full rounded-lg border border-gray-200 bg-transparent px-3 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
              value={c}
              onChange={(e) => onChangeLabel(ci, e.target.value)}
            />
          </div>
        ))}
      </div>

      {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
    </div>
  );
}
