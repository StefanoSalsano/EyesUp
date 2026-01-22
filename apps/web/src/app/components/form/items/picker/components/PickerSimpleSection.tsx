import React from 'react';
import Label from '@fe/app/components/form/Label';
import { useTranslation } from 'react-i18next';

type PickerSimpleSectionProps = {
  min: number;
  max: number;
  interval: number;
  onChange: (patch: { min?: number; max?: number; interval?: number }) => void;
  normalizeNumber: (v: unknown) => number;
};

export function PickerSimpleSection({
  min,
  max,
  interval,
  onChange,
  normalizeNumber,
}: PickerSimpleSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label className="block text-sm font-medium">{t('min')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={String(min)}
            onChange={(e) => onChange({ min: normalizeNumber(e.target.value) })}
          />
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('max')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={String(max)}
            onChange={(e) => onChange({ max: normalizeNumber(e.target.value) })}
          />
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('interval')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={String(interval)}
            onChange={(e) => {
              const parsed = normalizeNumber(e.target.value);
              const nextInterval = Math.max(0.0001, parsed || 0.1);
              onChange({ interval: nextInterval });
            }}
          />
        </div>
      </div>

      <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 text-xs text-gray-700">
        Picker semplice: invia solo <b>label/min/max/interval</b>. <b>dataJson</b> e <b>metaJson</b> non
        vengono inviati.
      </div>
    </div>
  );
}
