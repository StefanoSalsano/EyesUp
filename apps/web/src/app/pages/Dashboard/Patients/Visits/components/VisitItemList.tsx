import { ItemTreeNodeDto, ClinicalValueResponseDto, ValueDefDto } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { EyeSection } from './EyeSection';

interface VisitItemListProps {
  node: ItemTreeNodeDto;
  values: ClinicalValueResponseDto[];
  onEdit?: (node: ItemTreeNodeDto) => void;
}

export const VisitItemList = ({ node, values, onEdit }: VisitItemListProps) => {
  const { t } = useTranslation();

  // Filter values relevant to this node's definitions
  const nodeValues = values?.filter((v) => node.values.some((def) => def.id === v.valueDefId)) || [];

  const formatValue = (def: ValueDefDto, value: ClinicalValueResponseDto) => {
    const labelContent = (
      <div className="flex flex-col">
        <span className="font-medium text-gray-900 dark:text-white">
          {def.label}
          {def.type === 'checkbutton_year' && value.valText && (
            <span className="ml-1 font-normal">({value.valText})</span>
          )}
          {def.type === 'checkbutton_text' && value.valText && (
            <span className="ml-1 font-normal">: {value.valText}</span>
          )}
        </span>
        {def.icd10 && <span className="text-[10px] font-medium text-gray-400 uppercase">{def.icd10}</span>}
      </div>
    );

    if (def.type === 'checkbutton' || def.type === 'checkbutton_year' || def.type === 'checkbutton_text') {
      return labelContent;
    }

    if (def.type === 'note') {
      return (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold tracking-wider text-gray-400 uppercase">{t('notes')}</span>
          <span className="text-sm text-gray-900 italic dark:text-gray-300">{value.valText}</span>
        </div>
      );
    }

    return (
      <div className="flex flex-col">
        <span>{def.label}</span>
        {def.icd10 && <span className="text-[10px] font-medium text-gray-400 uppercase">{def.icd10}</span>}
      </div>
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
            values={nodeValues.filter((v) => v.eye === 'RIGHT')}
            definitions={node.values}
            renderValue={(def, val) => formatValue(def, val)}
          />

          {/* Left Eye (OS) on the RIGHT side */}
          <EyeSection
            title={t('leftEye')}
            side="left"
            values={nodeValues.filter((v) => v.eye === 'LEFT')}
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
