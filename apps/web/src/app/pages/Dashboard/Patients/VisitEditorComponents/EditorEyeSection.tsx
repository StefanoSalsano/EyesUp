import { ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';

interface EditorEyeSectionProps {
  title: string;
  definitions: ValueDefDto[];
  side: 'left' | 'right' | 'single';
  renderInput: (def: ValueDefDto) => React.ReactNode;
  showLabel?: boolean;
}

export const EditorEyeSection = ({
  title,
  definitions,
  side,
  renderInput,
  showLabel = true,
}: EditorEyeSectionProps) => {
  const { t } = useTranslation();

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
          <span className="text-10 font-black opacity-20 dark:text-white">
            {t(side === 'right' ? 'common:OD' : 'common:OS')}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-4 p-4">
        {definitions.map((def) => {
          if (def.type?.toLowerCase() === 'space') {
            return (
              <div key={def.id} className="py-2">
                <hr className="border-gray-100 dark:border-gray-800" />
              </div>
            );
          }

          return (
            <div key={def.id}>
              {showLabel && (
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-400">
                    {def.label}
                    {def.isRequired && (
                      <span className="ml-1 text-red-500" title={t('patients:visit.isRequiredBadge')}>
                        *
                      </span>
                    )}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {def.isPersistent && (
                      <span
                        className="text-sky-500 dark:text-sky-400"
                        title={t('patients:visit.isPersistentBadge')}
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M12 2v20M2 12h20M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                          <circle cx="12" cy="12" r="3" fill="currentColor" />
                        </svg>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {renderInput(def)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
