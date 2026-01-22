import React, { useEffect, useState } from 'react';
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

  const [draft, setDraft] = useState<{ min: string; max: string; interval: string }>({
    min: String(min),
    max: String(max),
    interval: String(interval),
  });

  // se arrivano nuovi valori dal parent (switch type / reset), riallinea i draft
  useEffect(() => {
    setDraft({ min: String(min), max: String(max), interval: String(interval) });
  }, [min, max, interval]);

  return (
    <div className="mt-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <Label className="block text-sm font-medium">{t('min')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={draft.min}
            onChange={(e) => setDraft((p) => ({ ...p, min: e.target.value }))}
            onBlur={() => {
              const next = normalizeNumber(draft.min);
              onChange({ min: next });
              setDraft((p) => ({ ...p, min: String(next) }));
            }}
          />
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('max')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={draft.max}
            onChange={(e) => setDraft((p) => ({ ...p, max: e.target.value }))}
            onBlur={() => {
              const next = normalizeNumber(draft.max);
              onChange({ max: next });
              setDraft((p) => ({ ...p, max: String(next) }));
            }}
          />
        </div>

        <div>
          <Label className="block text-sm font-medium">{t('interval')}</Label>
          <input
            className="h-11 w-full rounded-lg border border-gray-300 px-3 py-2"
            value={draft.interval}
            onChange={(e) => setDraft((p) => ({ ...p, interval: e.target.value }))}
            onBlur={() => {
              const parsed = normalizeNumber(draft.interval);
              const nextInterval = Math.max(0.0001, parsed || interval || 0.1);
              onChange({ interval: nextInterval });
              setDraft((p) => ({ ...p, interval: String(nextInterval) }));
            }}
          />
        </div>
      </div>
    </div>
  );
}
