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
    <div className="space-y-4">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
          {t('forms:items.picker.configLabel')}
        </span>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            {t('forms:items.tableHeaders.min')}
          </Label>
          <input
            className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
            value={draft.min}
            onChange={(e) => setDraft((p) => ({ ...p, min: e.target.value }))}
            onBlur={() => {
              const next = normalizeNumber(draft.min);
              onChange({ min: next });
              setDraft((p) => ({ ...p, min: String(next) }));
            }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            {t('forms:items.tableHeaders.max')}
          </Label>
          <input
            className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
            value={draft.max}
            onChange={(e) => setDraft((p) => ({ ...p, max: e.target.value }))}
            onBlur={() => {
              const next = normalizeNumber(draft.max);
              onChange({ max: next });
              setDraft((p) => ({ ...p, max: String(next) }));
            }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
            {t('forms:items.tableHeaders.interval')}
          </Label>
          <input
            className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent px-4 py-2 text-sm text-gray-800 transition-all placeholder:text-gray-400 focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:text-white/90 dark:placeholder:text-white/30"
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
