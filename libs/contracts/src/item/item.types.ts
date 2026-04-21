import { EyeScope, ItemStatus } from './item.enum';

export interface ValueDefDto {
  id: number;
  itemDefId: number;
  legacyId?: number | null;
  code?: string | null;
  label: string;
  seq: number;
  type: string;
  min: number | null;
  max: number | null;
  interval: number | null;
  dataJson: unknown | null;
  metaJson: unknown | null;
  def: string | null;
  isPersistent?: boolean | null;
  isRequired?: boolean | null;
  dictionaryId: number | null;
  icd10?: string | null;
}

export type ItemTreeNodeDto = {
  id: number;
  templateVersionId: number;
  type: string;
  parentId: number | null;
  code?: string | null;
  eyeScope: EyeScope;
  label: string;
  seq: number;
  description: string | null;
  status: ItemStatus;
  // Optional item-level flags (used by text items)
  isPersistent?: boolean;
  isRequired?: boolean;
  children: ItemTreeNodeDto[];
  values: ValueDefDto[];
};

export type ItemTreeResponseDto = {
  templateVersionId: number;
  items: ItemTreeNodeDto[];
};

export interface CreateValueDefDto {
  label: string;
  type: string;
  seq?: number;
  min?: number | null;
  max?: number | null;
  interval?: number | null;
  dataJson?: unknown | null;
  metaJson?: unknown | null;
  def?: string | null;
  isPersistent?: boolean;
  isRequired?: boolean;
  dictionaryId?: number | null;
  icd10?: string | null;
}

export interface CreateItemDto {
  templateVersionId: number;
  type: string;
  parentId?: number | null;
  label: string;
  seq?: number;
  eyeScope?: EyeScope;
  description?: string | null;
  status?: ItemStatus;
  values?: CreateValueDefDto[];
  children?: CreateItemDto[];
}

export interface UpdateItemDto extends Partial<CreateItemDto> {
  id?: number; // Optional as it's usually in the URL
}
