import React from 'react';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { useTranslation } from 'react-i18next';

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
    <div className="rounded-lg border border-gray-100 p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-semibold">
          {t('forms:items.picker.extraFields')}
          <span className="font-light lowercase">
            {' '}
            ({t('optional')}, {t('max')} 2)
          </span>
        </div>

        {!bcvaLocked && (
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
              disabled={extras.length >= 2}
              onClick={onAdd}
            >
              {t('forms:items.picker.addExtraFields')}
            </button>

            <button
              type="button"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
              disabled={extras.length === 0}
              onClick={onRemove}
            >
              {t('forms:items.picker.removeExtraFields')}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {extras.map((ex, ei) => (
          <div key={ex.key} className="rounded-lg border border-gray-200 p-3">
            <div className="mb-2 text-xs text-gray-500">{`${t('extra')} ${ei + 1}`}</div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="block text-xs font-medium">{t('label')}</Label>
                <input
                  className="h-10 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:bg-gray-50"
                  value={ex.label}
                  disabled={bcvaLocked}
                  placeholder={t('forms:items.picker.placeholderExtra')}
                  onChange={(e) => onChangeLabel(ei, e.target.value)}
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
