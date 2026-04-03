import { EyeScope, FormMode, ItemTreeNodeDto } from '@eyesup/contracts';

export type PickerValueType = 'picker_simple' | 'picker_advanced' | 'note';
export type PickerExtraType = 'string' | 'number';

export type PickerExtra = {
  key: 'extra1' | 'extra2';
  label: string;
  type: PickerExtraType;
};

export type PickerRow = {
  key: string;
  cols: string[];
  extras?: {
    extra1?: string | number;
    extra2?: string | number;
  };
};

export type PickerConfig = {
  min: number;
  max: number;
  interval: number;
  columns: string[];
  extras: PickerExtra[];
  rows: PickerRow[];
};

export type PickerAdvancedValueState = {
  id: string;
  label: string;
  type: 'picker_advanced';
  config: PickerConfig;
  isPersistent?: boolean;
  isRequired?: boolean;
};

export type PickerSimpleValueState = {
  id: string;
  label: string;
  type: 'picker_simple';
  min: number;
  max: number;
  interval: number;
  isPersistent?: boolean;
  isRequired?: boolean;
};

export type NoteValueState = {
  id: string;
  label: string;
  type: 'note';
  isPersistent?: boolean;
  isRequired?: boolean;
};

export type ItemPickerFormValueState = PickerAdvancedValueState | PickerSimpleValueState | NoteValueState;

export type ItemPickerFormState = {
  itemLabel: string;
  eyeScope: EyeScope;
  values: ItemPickerFormValueState[];
};

export interface ItemPickerFormProps {
  mode: FormMode;
  itemId?: string;
  initialData?: ItemTreeNodeDto;
}

export type PickerNumberDraft = {
  min: string;
  max: string;
  interval: string;
};

export type ConfigErrorKey = 'min' | 'max' | 'interval' | 'columns' | 'extras' | 'rows';

export type ValueFieldErrors = Partial<Record<'label' | 'type', string>> & {
  config?: Partial<Record<ConfigErrorKey, string>>;
};

export type FieldErrors = {
  itemLabel?: string;
  valuesRoot?: string;
  values?: ValueFieldErrors[];
};
