import { ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { EditorEyeSection } from './EditorEyeSection';
import Input from '@fe/app/components/form/input/InputField';
import classNames from 'classnames';
import { EditorProps } from './types';

export const EditorItemList = ({ node, values, onChange, validationErrors }: EditorProps) => {
  const { t } = useTranslation();
  const isDouble = node.eyeScope === 'double';

  const renderListOption = (def: ValueDefDto, eye: string) => {
    const type = def.type?.toLowerCase();
    const baseKey = `${def.id}_${eye}`;
    const boolKey = `${baseKey}_bool`;
    const textKey = `${baseKey}_text`;

    const isChecked =
      values[boolKey] !== undefined
        ? values[boolKey] === true
        : values[baseKey] === true ||
          ((type === 'checkbutton_year' || type === 'checkbutton_text') && !!values[baseKey]);

    const textValue =
      (values[textKey] as string) ??
      ((type === 'checkbutton_year' || type === 'checkbutton_text') && values[baseKey]
        ? String(values[baseKey])
        : '');

    const handleBoolChange = (checked: boolean) => {
      onChange(def.id, `${eye}_bool`, checked);
    };
    const handleTextChange = (val: string) => {
      onChange(def.id, `${eye}_text`, val);
    };

    const hasError = validationErrors?.missingValues.includes(baseKey);

    const toggleButtonClasses = classNames(
      'flex w-full items-center justify-between rounded-xl border p-4 transition-all duration-200 cursor-pointer min-h-[64px]',
      isChecked
        ? 'border-brand-500 bg-brand-50/50 text-brand-700 dark:border-brand-500 dark:bg-brand-900/20 dark:text-brand-400 shadow-sm'
        : hasError
          ? 'border-red-500 bg-red-50 text-red-700 dark:border-red-500 dark:bg-red-900/10 dark:text-red-400'
          : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:shadow-sm dark:border-gray-800 dark:bg-white/5 dark:text-gray-300 dark:hover:border-gray-700',
    );

    if (type === 'checkbutton') {
      return (
        <div onClick={() => handleBoolChange(!isChecked)} className={toggleButtonClasses}>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-base font-semibold">
                {def.label}
                {def.isRequired && <span className="ml-1 text-red-500">*</span>}
              </span>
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
                    <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                </span>
              )}
            </div>
            {def.icd10 && <span className="text-md font-normal text-gray-400">{def.icd10}</span>}
          </div>
        </div>
      );
    }

    if (type === 'checkbutton_year') {
      return (
        <div
          onClick={() => handleBoolChange(!isChecked)}
          className={classNames(toggleButtonClasses, 'h-auto flex-col items-start gap-4')}
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold">{def.label}</span>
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
                      <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                      <circle cx="12" cy="12" r="3" fill="currentColor" />
                    </svg>
                  </span>
                )}
              </div>
              {def.icd10 && <span className="text-md font-normal text-gray-400">{def.icd10}</span>}
            </div>
          </div>

          <div onClick={(e) => isChecked && e.stopPropagation()} className="w-full">
            <Input
              value={textValue}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                handleTextChange(val);
              }}
              placeholder={t('patients:page.fields.yearPlaceholder')}
              className="h-10 w-32 text-base disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
              disabled={!isChecked}
              type="tel"
              maxLength={4}
            />
          </div>
        </div>
      );
    }

    if (type === 'checkbutton_text') {
      return (
        <div
          onClick={() => handleBoolChange(!isChecked)}
          className={classNames(toggleButtonClasses, 'h-auto flex-col items-start gap-4')}
        >
          <div className="flex w-full items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold">
                  {def.label}
                </span>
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
                      <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                      <circle cx="12" cy="12" r="3" fill="currentColor" />
                    </svg>
                  </span>
                )}
              </div>
              {def.icd10 && <span className="text-md font-normal text-gray-400">{def.icd10}</span>}
            </div>
          </div>
          <div onClick={(e) => isChecked && e.stopPropagation()} className="w-full">
            <Input
              value={textValue}
              onChange={(e) => handleTextChange(e.target.value)}
              placeholder={t('patients:page.fields.textPlaceholder')}
              className="h-10 w-full text-base disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
              disabled={!isChecked}
            />
          </div>
        </div>
      );
    }

    if (type === 'note') {
      return (
        <div className="mt-2">
          <div className="mb-2 flex items-center justify-between">
            <label className="block text-sm font-semibold tracking-wide text-gray-500 uppercase dark:text-gray-400">
              {def.label}
              {def.isRequired && <span className="ml-1 text-red-500">*</span>}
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
                    <path d="M12 2a10 10 0 0 1 10 10M12 2a10 10 0 0 0-10 10M12 22a10 10 0 0 0 10-10M12 22a10 10 0 0 1-10-10" />
                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                  </svg>
                </span>
              )}
            </div>
          </div>
          <textarea
            value={(values[textKey] as string) || (values[baseKey] as string) || ''}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder={t('common:addNotePlaceholder')}
            className={classNames(
              'focus:border-brand-500 focus:ring-brand-500 min-h-[100px] w-full rounded-xl border-gray-200 bg-gray-50 p-4 text-base dark:border-gray-800 dark:bg-gray-900/50 dark:text-white',
              hasError ? 'border-red-500! focus:border-red-500! focus:ring-red-500!' : '',
            )}
          />
        </div>
      );
    }

    return <div className="text-xs text-red-500">Unknown type: {type}</div>;
  };

  return (
    <div className="mb-6 rounded-lg border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-white/5">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="text-xl font-bold text-gray-900 dark:text-white">{node.label}</h4>
        </div>
        {isDouble && (
          <div className="hidden text-[10px] font-bold tracking-widest text-gray-400 uppercase sm:block">
            {t('common:doubleEyeScope')}
          </div>
        )}
      </div>

      {isDouble ? (
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <EditorEyeSection
            title={t('common:rightEye')}
            side="right"
            definitions={node.values}
            renderInput={(def) => renderListOption(def, 'right')}
            showLabel={false}
          />
          <EditorEyeSection
            title={t('common:leftEye')}
            side="left"
            definitions={node.values}
            renderInput={(def) => renderListOption(def, 'left')}
            showLabel={false}
          />
        </div>
      ) : (
        <EditorEyeSection
          title=""
          side="single"
          definitions={node.values}
          renderInput={(def) => renderListOption(def, 'none')}
          showLabel={false}
        />
      )}
    </div>
  );
};
