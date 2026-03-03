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
              {showLabel && side === 'single' && (
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  {def.label}
                </label>
              )}
              {showLabel && side !== 'single' && (
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-400">
                  {def.label}
                </label>
              )}

              {renderInput(def)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
