import { ItemTreeNodeDto } from '@eyesup/contracts';
import { EditorItemInput } from './EditorItemInput';
import { EditorItemPicker } from './EditorItemPicker';

interface ValidationErrors {
  missingValues: string[];
  missingNodes: number[];
}

interface EditorItemRendererProps {
  node: ItemTreeNodeDto;
  values: Record<string, string | number | boolean>;
  onChange: (valueDefId: number, eye: string, val: string | number | boolean) => void;
  validationErrors?: ValidationErrors;
}

export const EditorItemRenderer = ({ node, values, onChange, validationErrors }: EditorItemRendererProps) => {
  const itemType = node.type?.toLowerCase();

  if (itemType === 'text' || itemType === 'input') {
    return <EditorItemInput node={node} values={values} onChange={onChange} validationErrors={validationErrors} />;
  }

  if (itemType === 'picker') {
    return <EditorItemPicker node={node} values={values} onChange={onChange} validationErrors={validationErrors} />;
  }

  return null;
};
