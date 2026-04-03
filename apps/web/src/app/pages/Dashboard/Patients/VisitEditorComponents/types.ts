import { ItemTreeNodeDto } from '@eyesup/contracts';

export interface ValidationErrors {
  missingValues: string[];
  missingNodes: number[];
}

export interface EditorProps {
  node: ItemTreeNodeDto;
  values: Record<string, string | number | boolean>;
  onChange: (valueDefId: number, eye: string, val: string | number | boolean) => void;
  validationErrors?: ValidationErrors;
}
