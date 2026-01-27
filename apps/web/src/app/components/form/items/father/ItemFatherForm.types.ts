import { EyeScope, FormMode, ItemTreeNodeDto } from '@eyesup/contracts';

export type ItemFatherFormState = {
    itemLabel: string;
    eyeScope: EyeScope;
};

export interface ItemFatherFormProps {
    mode: FormMode;
    itemId?: string;
    initialData?: ItemTreeNodeDto;
}

export type FieldErrors = {
    itemLabel?: string;
};
