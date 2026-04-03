import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { EditorEyeSection } from './EditorEyeSection';
import Input from '@fe/app/components/form/input/InputField';
import Select from '@fe/app/components/form/Select';
import classNames from 'classnames';

interface ValidationErrors {
  missingValues: string[];
  missingNodes: number[];
}

interface EditorItemInputProps {
  node: ItemTreeNodeDto;
  values: Record<string, string | number | boolean>;
  onChange: (valueDefId: number, eye: string, val: string | number | boolean) => void;
  validationErrors?: ValidationErrors;
}

export const EditorItemInput = ({ node, values, onChange, validationErrors }: EditorItemInputProps) => {
  const { t } = useTranslation();

  const isDouble = node.eyeScope === 'double';

  const renderInput = (def: ValueDefDto, eye: string) => {
    const key = `${def.id}_${eye}`;
    const val = values[key] ?? '';

    const hasError = validationErrors?.missingValues.includes(key);

    if (def.type === 'picker' && def.min !== null && def.max !== null && def.interval !== null) {
      const options: { value: string; label: string }[] = [];
      const steps = Math.floor((def.max - def.min) / def.interval);

      for (let i = 0; i <= steps; i++) {
        const numVal = def.min + i * def.interval;
        const strVal = parseFloat(numVal.toFixed(10)).toString();
        options.push({ value: strVal, label: strVal });
      }

      return (
        <div className="flex flex-col gap-1 w-full">
          <Select
            options={options}
            defaultValue={String(val)}
            onChange={(v) => onChange(def.id, eye, v)}
            className={classNames("bg-white dark:bg-gray-800", hasError ? "!border-red-500 !ring-red-500" : "")}
            placeholder={def.label}
          />
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-1 w-full">
        <Input
          value={val as string | number}
          onChange={(e) => onChange(def.id, eye, e.target.value)}
          className={classNames("bg-white dark:bg-gray-800", hasError ? "!border-red-500 focus:!border-red-500 focus:!ring-red-500" : "")}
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
          <EditorEyeSection // Right eye on the LEFT side to match VisitItemRenderer
            title={t('common:rightEye')}
            side="right"
            definitions={node.values}
            renderInput={(def) => renderInput(def, 'right')}
          />
          <EditorEyeSection // Left eye on the RIGHT side
            title={t('common:leftEye')}
            side="left"
            definitions={node.values}
            renderInput={(def) => renderInput(def, 'left')}
          />
        </div>
      ) : (
        <EditorEyeSection
          title=""
          side="single"
          definitions={node.values}
          renderInput={(def) => renderInput(def, 'none')}
        />
      )}
    </div>
  );
};
