import { ValueDefDto, ClinicalValueResponseDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';

interface EyeSectionProps {
  title: string;
  values: ClinicalValueResponseDto[];
  definitions: ValueDefDto[];
  side: 'left' | 'right' | 'single';
  renderValue: (def: ValueDefDto, value: ClinicalValueResponseDto) => React.ReactNode;
}

export const EyeSection = ({ title, values, definitions, side, renderValue }: EyeSectionProps) => {
  const { t } = useTranslation();

  // Filter out records with no meaningful content:
  // - unchecked booleans (valBool===false), empty text, or absent numeric values
  const visibleValues = values.filter(
    (v) => v.valBool === true || (typeof v.valText === 'string' && v.valText !== '') || v.valNum != null,
  );

  if (visibleValues.length === 0) {
    return (
      <div
        className={twMerge(
          'flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-6 text-center dark:border-gray-800 dark:bg-gray-900/40',
          side !== 'single' ? 'h-full min-h-[150px]' : 'py-8',
        )}
      >
        <p className="text-sm text-gray-400 dark:text-gray-500">{t('patients:page.noValues')}</p>
      </div>
    );
  }

  return (
    <div
      className={twMerge(
        'rounded-2xl border border-gray-100 bg-white p-1 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900',
        side !== 'single' && 'h-full',
      )}
    >
      {side !== 'single' && (
        <div className="mb-4 flex items-center justify-between px-5 pt-5">
          <span
            className={twMerge(
              'text-xs font-bold tracking-widest uppercase',
              side === 'right' ? 'text-brand-600 dark:text-brand-400' : 'text-blue-500 dark:text-blue-400',
            )}
          >
            {title}
          </span>
          <span className="text-[10px] font-black opacity-20 dark:text-white">
            {side === 'right' ? 'OD' : 'OS'}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-2 p-2">
        {/* Iterate definitions to preserve template order (matches editor order) */}
        {definitions.map((def) => {
          const val = visibleValues.find((v) => v.valueDefId === def.id);
          if (!val) return null;

          return (
            <div
              key={val.id}
              className="group relative flex items-start gap-3 rounded-xl bg-gray-50 px-4 py-3 transition-colors hover:bg-gray-100 dark:bg-gray-800/50 dark:hover:bg-gray-800"
            >
              {/* Check icon/indicator */}
              {def.type !== 'note' && (
                <div
                  className={twMerge(
                    'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border bg-white dark:bg-gray-900',
                    side === 'right'
                      ? 'border-brand-200 text-brand-500 dark:border-brand-900'
                      : side === 'left'
                        ? 'border-blue-200 text-blue-500 dark:border-blue-900'
                        : 'border-gray-200 text-gray-500 dark:border-gray-700',
                  )}
                >
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}

              <div className="flex-1 text-sm leading-6">
                {renderValue(def, val)}
                {def.isPersistent && val.updatedAt && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-500 ring-1 ring-sky-500/10 ring-inset dark:bg-sky-900/20">
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                        <circle cx="12" cy="12" r="3" fill="currentColor" />
                      </svg>
                    </div>
                    <span className="text-[11px] font-medium text-sky-600 opacity-80 dark:text-sky-400">
                      {t('patients:visit.isPersistentBadge')} • {t('lastUpdate')}: {new Date(val.updatedAt).toLocaleDateString()} {new Date(val.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
