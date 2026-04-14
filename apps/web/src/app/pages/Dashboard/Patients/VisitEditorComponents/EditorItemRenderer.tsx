import { EditorItemInput } from './EditorItemInput';
import { EditorItemPicker } from './EditorItemPicker';

import { EditorProps } from './types';

export const EditorItemRenderer = ({ node, values, onChange, validationErrors }: EditorProps) => {
  const itemType = node.type?.toLowerCase();

  if (itemType === 'text' || itemType === 'input') {
    return (
      <EditorItemInput node={node} values={values} onChange={onChange} validationErrors={validationErrors} />
    );
  }

  if (itemType === 'picker') {
    return (
      <EditorItemPicker node={node} values={values} onChange={onChange} validationErrors={validationErrors} />
    );
  }

  return null;
};
