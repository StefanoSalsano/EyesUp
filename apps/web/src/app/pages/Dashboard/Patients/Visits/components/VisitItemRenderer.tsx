import { ItemTreeNodeDto, ClinicalValueResponseDto } from '@eyesup/contracts';
import { VisitItemList, VisitItemText, VisitItemInput, VisitItemPicker, VisitItemFather } from './index';

interface VisitItemRendererProps {
  node: ItemTreeNodeDto;
  values: ClinicalValueResponseDto[];
  onEdit?: (node: ItemTreeNodeDto) => void;
}

export const VisitItemRenderer = ({ node, values, onEdit }: VisitItemRendererProps) => {
  if (node.type === 'father') {
    return <VisitItemFather node={node} values={values} onEdit={onEdit} />;
  }

  if (node.type === 'list') {
    return <VisitItemList node={node} values={values} onEdit={onEdit} />;
  }

  if (node.type === 'text') {
    return <VisitItemText node={node} values={values} onEdit={onEdit} />;
  }

  if (node.type === 'input') {
    return <VisitItemInput node={node} values={values} onEdit={onEdit} />;
  }

  if (node.type === 'picker') {
    return <VisitItemPicker node={node} values={values} onEdit={onEdit} />;
  }

  return null;
};
