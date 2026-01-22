import React from 'react';
import Label from '@fe/app/components/form/Label';
import { useTranslation } from 'react-i18next';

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
    <div className="rounded-lg border border-gray-100 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold">
          {t('columns')}{' '}
          <span className="font-light lowercase">
            ({t('max')} {maxColumns})
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
            disabled={columns.length >= maxColumns}
            onClick={onAdd}
          >
            {t('forms:items.picker.addCol')}
          </button>
          <button
            type="button"
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
            disabled={columns.length <= 1}
            onClick={onRemove}
          >
            {t('forms:items.picker.removeCol')}
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        {columns.map((c, ci) => (
          <div key={ci}>
            <Label className="block text-xs font-medium">
              {t('column')} {ci + 1}
            </Label>
            <input
              className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2"
              value={c}
              onChange={(e) => onChangeLabel(ci, e.target.value)}
            />
          </div>
        ))}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
