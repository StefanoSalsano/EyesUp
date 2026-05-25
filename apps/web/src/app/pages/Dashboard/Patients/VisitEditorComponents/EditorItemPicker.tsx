import { ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { EditorEyeSection } from './EditorEyeSection';
import LiveSearchSelect from '../../../../components/form/LiveSearchSelect';
import Input from '@fe/app/components/form/input/InputField';
import classNames from 'classnames';
import { EditorProps } from './types';

const formatNumericSign = (valStr: string | number): string => {
  if (valStr === undefined || valStr === null) return '';
  const str = String(valStr).trim();
  if (str === '') return str;
  if (str.startsWith('+')) return str;
  const num = Number(str.replace(',', '.'));
  if (!isNaN(num) && num > 0) {
    return `+${str}`;
  }
  return str;
};

const sortKeysNumerically = (keys: string[]): string[] => {
  return [...keys].sort((a, b) => {
    const numA = Number(a.replace(',', '.'));
    const numB = Number(b.replace(',', '.'));
    
    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }
    return a.localeCompare(b);
  });
};

interface PickerExtra {
  key: string;
  label: string;
  type?: string;
}

interface PickerMeta {
  rows?: Record<string, Record<string, unknown>>;
  extras?: PickerExtra[];
}

export const EditorItemPicker = ({ node, values, onChange, validationErrors }: EditorProps) => {
  const { t } = useTranslation();

  const isDouble = node.eyeScope === 'double';

  const renderInput = (def: ValueDefDto, eye: string) => {
    const key = `${def.id}_${eye}`;
    const rawVal = values[key] ?? '';
    let validKey = String(rawVal);
    let extraValues: Record<string, unknown> = {};

    // Try to parse if it's a JSON string (for complex values with extras)
    try {
      if (typeof rawVal === 'string' && (rawVal.startsWith('{') || rawVal.startsWith('['))) {
        const parsed = JSON.parse(rawVal);
        if (parsed.value) {
          validKey = String(parsed.value);
          extraValues = parsed;
        }
      }
    } catch {
      // ignore
    }

    const hasError = validationErrors?.missingValues.includes(key);

    // --- 1. Complex Picker (DataJson + MetaJson) ---
    if (def.dataJson && def.label && def.label.includes('|')) {
      const labels = def.label.split('|');
      let mapping: Record<string, string> = {};
      try {
        mapping =
          typeof def.dataJson === 'string'
            ? JSON.parse(def.dataJson)
            : (def.dataJson as Record<string, string>);
      } catch (e) {
        console.error('Error parsing dataJson', e);
      }

      const keys = sortKeysNumerically(Object.keys(mapping));
      const metaJson = def.metaJson as PickerMeta; // Cast for easier access

      // Helper to update value
      const handleComplexChange = (newKey: string) => {
        // Check if we have extras to update
        if (metaJson?.rows?.[newKey]) {
          const params = metaJson.rows[newKey];
          // Create composite object
          const newVal = {
            value: newKey,
            ...params,
          };
          onChange(def.id, eye, JSON.stringify(newVal));
        } else {
          onChange(def.id, eye, newKey);
        }
      };

      // Helper to update manually edited extra
      const handleExtraChange = (extraKey: string, newVal: string | number) => {
        const currentObj: Record<string, unknown> = { ...extraValues, value: validKey };
        currentObj[extraKey] = newVal;
        onChange(def.id, eye, JSON.stringify(currentObj));
      };

      return (
        <div className="space-y-4">
          {/* Render Synced Selects - Vertical Layout */}
          <div className="flex flex-col gap-3 rounded-lg border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/30">
            {labels.map((label, index) => {
              // Build options for this column
              const options = [
                { value: '', label: `- ${t('common:select')} -` }, // Reset option
                ...keys.map((k) => {
                  const valStr = mapping[k];
                  const parts = valStr ? valStr.split('|') : [];
                  const displayVal = parts[index] || valStr || k;
                  return { value: k, label: formatNumericSign(displayVal) };
                }),
              ];

              return (
                <div key={index} className="flex flex-col gap-1">
                  <label className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                    {label}
                  </label>
                  <LiveSearchSelect
                    options={options}
                    onChange={handleComplexChange}
                    defaultValue={validKey}
                    placeholder={`${t('common:select')} ${label}`}
                    className={classNames(
                      'w-full bg-white dark:bg-gray-900',
                      hasError && !validKey ? 'border-red-500! ring-red-500!' : '',
                    )}
                  />
                </div>
              );
            })}
          </div>

          {/* Render Extras */}
          {validKey && metaJson?.extras && Array.isArray(metaJson.extras) && metaJson.extras.length > 0 && (
            <div className="grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800/50">
              {metaJson.extras.map((extra: PickerExtra) => (
                <div key={extra.key}>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {extra.label}
                  </label>
                  <Input
                    value={(extraValues[extra.key] as string | number) ?? ''}
                    onChange={(e) => handleExtraChange(extra.key, e.target.value)}
                    placeholder={extra.label}
                    type={extra.type === 'number' ? 'number' : 'text'}
                    className="border-gray-300 bg-white font-medium text-gray-900 disabled:bg-white disabled:opacity-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:disabled:bg-gray-900"
                    disabled={true}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // --- 2. Standard Select (No pipes, just flat list) ---
    if (def.dataJson) {
      let options: { value: string; label: string }[] = [{ value: '', label: `— ${t('common:none')} —` }];
      try {
        const mapping =
          typeof def.dataJson === 'string'
            ? JSON.parse(def.dataJson)
            : (def.dataJson as Record<string, string>);

        options = [
          { value: '', label: `— ${t('common:none')} —` },
          ...sortKeysNumerically(Object.keys(mapping)).map((k) => ({
            value: k,
            label: formatNumericSign(mapping[k] || k),
          })),
        ];
      } catch (e) {
        console.error('Error parsing dataJson for picker', e);
      }
      return (
        <div className="flex flex-col gap-1">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{def.label}</label>
            {def.isPersistent && (
              <span className="text-sky-500 dark:text-sky-400" title={t('patients:visit.isPersistentBadge')}>
                <svg
                  width="12"
                  height="12"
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
              </span>
            )}
          </div>
          <LiveSearchSelect
            options={options}
            onChange={(value) => onChange(def.id, eye, value)}
            defaultValue={validKey}
            placeholder={`${t('common:select')} ${def.label}`}
            className={classNames('w-full', hasError ? 'border-red-500! ring-red-500!' : '')}
          />
          {hasError && (
            <span className="text-xs text-red-500">
              {t('patients:page.fields.required', 'Campo obbligatorio')}
            </span>
          )}
        </div>
      );
    }

    // --- 3. Simple Picker (Interval) ---
    if (def.min !== null && def.max !== null && def.interval !== null) {
      const options: { value: string; label: string }[] = [{ value: '', label: `— ${t('common:none')} —` }];
      // Handle floating point precision issues
      const precision = String(def.interval).split('.')[1]?.length || 0;
      const factor = Math.pow(10, precision);

      for (let i = def.min * factor; i <= def.max * factor; i += def.interval * factor) {
        const val = (i / factor).toFixed(precision); // Keep precision
        options.push({ value: val, label: formatNumericSign(val) });
      }

      return (
        <div className="flex flex-col gap-1">
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{def.label}</label>
            {def.isPersistent && (
              <span className="text-sky-500 dark:text-sky-400" title={t('patients:visit.isPersistentBadge')}>
                <svg
                  width="12"
                  height="12"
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
              </span>
            )}
          </div>
          <LiveSearchSelect
            options={options}
            onChange={(value) => onChange(def.id, eye, value)}
            defaultValue={validKey}
            placeholder={`${t('common:select')} ${def.label}`}
            className={classNames('w-full', hasError ? 'border-red-500! ring-red-500!' : '')}
          />
          {hasError && (
            <span className="text-xs text-red-500">
              {t('patients:page.fields.required', 'Campo obbligatorio')}
            </span>
          )}
        </div>
      );
    }

    // --- 4. Fallback Input ---
    return (
      <div className="flex flex-col gap-1">
        <div className="mb-1 flex items-center justify-between">
          <label className="text-xs font-semibold tracking-wide text-gray-500 uppercase">{def.label}</label>
          {def.isPersistent && (
            <span className="text-sky-500 dark:text-sky-400" title={t('patients:visit.isPersistentBadge')}>
              <svg
                width="12"
                height="12"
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
            </span>
          )}
        </div>
        <Input
          value={validKey}
          onChange={(e) => onChange(def.id, eye, e.target.value)}
          className={classNames(
            'bg-white dark:bg-gray-800',
            hasError ? 'border-red-500! focus:border-red-500! focus:ring-red-500!' : '',
          )}
          placeholder={def.label}
        />
      </div>
    );
  };

  return (
    <div className="mb-6 rounded-lg border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-white/5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h4 className="text-lg font-bold text-gray-900 dark:text-white">{node.label}</h4>
        </div>
        {isDouble && (
          <div className="hidden text-[10px] font-bold tracking-widest text-gray-400 uppercase sm:block">
            {t('common:doubleEyeScope')}
          </div>
        )}
      </div>

      {isDouble ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <EditorEyeSection
            title={t('common:rightEye')}
            side="right"
            definitions={node.values}
            renderInput={(def) => renderInput(def, 'right')}
            showLabel={false}
          />
          <EditorEyeSection
            title={t('common:leftEye')}
            side="left"
            definitions={node.values}
            renderInput={(def) => renderInput(def, 'left')}
            showLabel={false}
          />
        </div>
      ) : (
        <EditorEyeSection
          title=""
          side="single"
          definitions={node.values}
          renderInput={(def) => renderInput(def, 'none')}
          showLabel={false}
        />
      )}
    </div>
  );
};
