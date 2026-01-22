import React from 'react';
import Label from '@fe/app/components/form/Label';
import Select from '@fe/app/components/form/Select';
import { useTranslation } from 'react-i18next';

type ValueType = 'picker_simple' | 'picker_advanced' | 'note';

type ValueCardProps = {
  index: number;
  valueLabel: string;
  type: ValueType;
  isAdvanced: boolean;
  isSimple: boolean;

  labelError?: string;
  typeError?: string;

  computedLabelForAdvanced?: string;

  onChangeLabel: (v: string) => void;
  onChangeType: (next: ValueType) => void;
  onRemove: () => void;

  disableRemove: boolean;

  simpleSection?: React.ReactNode;
  advancedSection?: React.ReactNode;
};

export function ValueCard({
  valueLabel,
  type,
  isAdvanced,
  isSimple,
  labelError,
  typeError,
  computedLabelForAdvanced,
  onChangeLabel,
  onChangeType,
  onRemove,
  disableRemove,
  simpleSection,
  advancedSection,
}: ValueCardProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-lg border border-gray-200 p-3">
      <div className="grid gap-8 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label className="block text-sm font-medium">{t('label')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2 disabled:border-gray-200 disabled:bg-gray-50 disabled:text-gray-500 disabled:shadow-none"
            value={isAdvanced ? (computedLabelForAdvanced ?? '') : valueLabel}
            disabled={isAdvanced}
            onChange={(e) => onChangeLabel(e.target.value)}
            placeholder={t('forms:items.picker.placeholderValue')}
          />
          {labelError && <p className="text-sm text-red-600">{labelError}</p>}
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('type')}</Label>
          <Select
            options={[
              { value: 'picker_simple', label: 'picker semplice' },
              { value: 'picker_advanced', label: 'picker avanzato' },
              { value: 'note', label: 'note' },
            ]}
            defaultValue={type}
            placeholder={t('select')}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
            onChange={(e) => onChangeType(e as ValueType)}
          />
          {typeError && <p className="text-sm text-red-600">{typeError}</p>}
        </div>
      </div>

      {isSimple && simpleSection}
      {isAdvanced && advancedSection}

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onRemove}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-50"
          disabled={disableRemove}
        >
          {t('remove')}
        </button>
      </div>
    </div>
  );
}
