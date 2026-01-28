import { EyeScope, FormMode, ItemTreeNodeDto } from '@eyesup/contracts';

export type ChildItemType = 'list' | 'text' | 'input' | 'picker';
export type ItemValueType = 'checkbutton' | 'checkbutton_year' | 'checkbutton_text' | 'note';

export type ItemValueState = {
    id?: number;
    dndId: string;
    label: string;
    type: ItemValueType;
};

export type ChildItemState = {
    id?: number;
    dndId: string;
    label: string;
    type: ChildItemType;
    eyeScope: EyeScope;
    values: ItemValueState[];
};

export type ItemFatherFormState = {
    id?: number;
    templateVersionId: number;
    itemLabel: string;
    eyeScope: EyeScope;
    children: ChildItemState[];
};

export interface ItemFatherFormProps {
    mode: FormMode;
    itemId?: string;
    initialData?: ItemTreeNodeDto;
}

export type ValueError = { label?: string; type?: string };
export type ChildError = {
    label?: string;
    values?: Record<number, ValueError>;
};

export type FieldErrors = {
    itemLabel?: string;
    childrenRoot?: string;
    children?: Record<number, ChildError>;
};
