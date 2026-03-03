import { ItemTreeNodeDto } from '@eyesup/contracts';
import { EditorItemInput } from './EditorItemInput';
import { EditorItemPicker } from './EditorItemPicker';

interface EditorItemRendererProps {
  node: ItemTreeNodeDto;
  values: Record<string, string | number | boolean>;
  onChange: (valueDefId: number, eye: string, val: string | number | boolean) => void;
}

export const EditorItemRenderer = ({ node, values, onChange }: EditorItemRendererProps) => {
  const itemType = node.type?.toLowerCase();

  if (itemType === 'text' || itemType === 'input') {
    return <EditorItemInput node={node} values={values} onChange={onChange} />;
  }

  if (itemType === 'picker') {
    return <EditorItemPicker node={node} values={values} onChange={onChange} />;
  }

  return null;
};
