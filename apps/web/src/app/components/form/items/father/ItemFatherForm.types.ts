import { EyeScope, FormMode, ItemTreeNodeDto } from '@eyesup/contracts';

// Child item types
export type ChildItemType = 'list' | 'text' | 'input' | 'picker';

// Value types per ogni child type
export type ListValueType = 'checkbutton' | 'checkbutton_year' | 'checkbutton_text' | 'note';
export type TextValueType = 'text';
export type InputValueType = 'float' | 'float(2,2)' | 'integer(3)' | 'picker' | 'note';
export type PickerValueType = 'picker_simple' | 'picker_advanced' | 'note';

// Picker config types (riutilizzati da ItemPickerForm)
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

// Base value state con dndId
type BaseValueState = {
    id?: number;
    dndId: string;
    label: string;
};

// Value states per LIST
export type ListValueState = BaseValueState & {
    type: ListValueType;
};

// Value states per TEXT (tipo fisso)
export type TextValueState = BaseValueState & {
    type: TextValueType;
};

// Value states per INPUT
export type InputValueState = BaseValueState & {
    type: InputValueType;
};

// Value states per PICKER
export type PickerSimpleValueState = BaseValueState & {
    type: 'picker_simple';
    min: number;
    max: number;
    interval: number;
};

export type PickerAdvancedValueState = BaseValueState & {
    type: 'picker_advanced';
    config: PickerConfig;
};

export type PickerNoteValueState = BaseValueState & {
    type: 'note';
};

export type PickerChildValueState = PickerSimpleValueState | PickerAdvancedValueState | PickerNoteValueState;

// Union di tutti i value state possibili
export type ItemValueState = ListValueState | TextValueState | InputValueState | PickerChildValueState;

// Child item state
export type ChildItemState = {
    id?: number;
    dndId: string;
    label: string;
    type: ChildItemType;
    eyeScope: EyeScope;
    values: ItemValueState[];
};

// Form state principale
export type ItemFatherFormState = {
    id?: number;
    templateVersionId: number;
    itemLabel: string;
    eyeScope: EyeScope;
    children: ChildItemState[];
};

// Props
export interface ItemFatherFormProps {
    mode: FormMode;
    itemId?: string;
    initialData?: ItemTreeNodeDto;
}

// Errors
export type ValueError = { label?: string; type?: string; config?: Record<string, string> };
export type ChildError = {
    label?: string;
    values?: Record<number, ValueError>;
};

export type FieldErrors = {
    itemLabel?: string;
    childrenRoot?: string;
    children?: Record<number, ChildError>;
};

// Picker drafts per input numerici
export type PickerNumberDraft = {
    min: string;
    max: string;
    interval: string;
};
