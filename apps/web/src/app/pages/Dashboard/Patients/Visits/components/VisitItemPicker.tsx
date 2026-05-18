import { ItemTreeNodeDto, ClinicalValueResponseDto, ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { EyeSection } from './EyeSection';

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

interface VisitItemPickerProps {
  node: ItemTreeNodeDto;
  values: ClinicalValueResponseDto[];
  onEdit?: (node: ItemTreeNodeDto) => void;
}

interface PickerExtra {
  key: string;
  label: string;
}

interface PickerMeta {
  columns?: string[];
  extras?: PickerExtra[];
  rows?: Record<string, unknown>;
}

export const VisitItemPicker = ({ node, values, onEdit }: VisitItemPickerProps) => {
  const { t } = useTranslation();

  const nodeValues = values?.filter((v) => node.values.some((def) => def.id === v.valueDefId)) || [];

  const formatValue = (def: ValueDefDto, value: ClinicalValueResponseDto) => {
    let key = value.valText ?? '';
    let extraValues: Record<string, unknown> = {};

    try {
      if (key.startsWith('{') || key.startsWith('[')) {
        const parsed = JSON.parse(key);
        if (parsed.value) {
          key = String(parsed.value);
          extraValues = parsed;
        }
      }
    } catch {
      // ignore
    }

    // Check if it's a composite label (e.g. "LOGMAR|LETTERE|DECIMALE|SNELLEN")
    if (def.label && def.label.includes('|') && key) {
      const labels = def.label.split('|');
      let displayValues: string[] = [];

      // Try to find the mapped values in dataJson
      if (def.dataJson) {
        try {
          // dataJson is likely a JSON string or object.
          // If it's already an object (as per DTO typing implied usage), cast it.
          // If it's a string, parse it.
          const mapping =
            typeof def.dataJson === 'string'
              ? JSON.parse(def.dataJson)
              : (def.dataJson as Record<string, string>);

          // key is the lookup value (e.g. "0.0", "0.1", "-0.1")
          // The value in mapping should be something like "0,0|84-88|10/10|20/20"
          const mappedValue = mapping[key];

          if (mappedValue) {
            displayValues = mappedValue.split('|');
          } else {
            // Fallback if key not found, just show the raw value repeated or single
            displayValues = [key];
          }
        } catch (e) {
          console.error('Error parsing dataJson for picker', e);
          displayValues = [key];
        }
      } else {
        displayValues = [key];
      }

      const metaJson = def.metaJson as PickerMeta;

      const gridCols =
        labels.length === 2
          ? 'grid-cols-2'
          : labels.length === 3
            ? 'grid-cols-3'
            : labels.length >= 4
              ? 'grid-cols-4'
              : 'grid-cols-1';

      return (
        <div className="flex flex-col gap-1">
          <div className={`grid gap-2 ${gridCols}`}>
            {labels.map((label, index) => (
              <div key={label} className="flex flex-col">
                <span className="mb-0.5 text-xs font-medium tracking-wider text-gray-900 uppercase opacity-70 dark:text-white">
                  {label}
                </span>
                <span className="font-normal text-gray-700 dark:text-gray-300">
                  {displayValues[index] ? formatNumericSign(displayValues[index]) : '-'}
                </span>
              </div>
            ))}
          </div>
          {/* Render Extras if present in value */}
          {metaJson?.extras &&
            Array.isArray(metaJson.extras) &&
            metaJson.extras.some((e: PickerExtra) => extraValues[e.key]) && (
              <div className="mt-2 flex flex-col gap-1 rounded-md bg-gray-50 p-2 dark:bg-gray-800/50">
                {metaJson.extras.map((extra: PickerExtra) => {
                  const val = extraValues[extra.key] as string | number | undefined;
                  if (val === undefined || val === null || val === '') return null;
                  return (
                    <span key={extra.key} className="text-sm text-gray-500 dark:text-gray-400">
                      {extra.label}: <span className="font-medium text-gray-900 dark:text-white">{val}</span>
                    </span>
                  );
                })}
              </div>
            )}
        </div>
      );
    }

    if (def.type === 'note') {
      return (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">{t('notes')}</span>
          <span className="text-sm text-gray-900 italic dark:text-gray-300">{key}</span>
        </div>
      );
    }

    return (
      <span className="font-medium text-gray-900 dark:text-white">
        {def.label}:{key && <span className="ml-1 font-normal text-gray-700 dark:text-gray-300">{formatNumericSign(key)}</span>}
      </span>
    );
  };

  const handleClick = (e: React.MouseEvent) => {
    if (onEdit) {
      e.stopPropagation();
      onEdit(node);
    }
  };

  return (
    <div
      className={`mb-8 last:mb-0 ${onEdit ? 'cursor-pointer rounded-lg p-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/5' : ''}`}
      onClick={handleClick}
    >
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white">{node.label}</h3>
        {node.eyeScope === 'double' && (
          <div className="hidden text-[10px] font-bold tracking-widest text-gray-400 uppercase sm:block">
            {t('common:doubleEyeScope', 'Binoculare')}
          </div>
        )}
      </div>

      {node.eyeScope === 'double' ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Right Eye (OD) on the LEFT side */}
          <EyeSection
            title={t('rightEye')}
            side="right"
            values={nodeValues.filter((v) => v.eye === 'right')}
            definitions={node.values}
            renderValue={(def, val) => formatValue(def, val)}
          />

          {/* Left Eye (OS) on the RIGHT side */}
          <EyeSection
            title={t('leftEye')}
            side="left"
            values={nodeValues.filter((v) => v.eye === 'left')}
            definitions={node.values}
            renderValue={(def, val) => formatValue(def, val)}
          />
        </div>
      ) : (
        <EyeSection
          title=""
          side="single"
          values={nodeValues}
          definitions={node.values}
          renderValue={(def, val) => formatValue(def, val)}
        />
      )}
    </div>
  );
};
