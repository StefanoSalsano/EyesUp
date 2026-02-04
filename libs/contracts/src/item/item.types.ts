import { EyeScope, ItemStatus } from './item.enum';

export interface ValueDefDto {
  id: number;
  itemDefId: number;
  legacyId?: number | null;
  label: string;
  seq: number;
  type: string;
  min: number | null;
  max: number | null;
  interval: number | null;
  dataJson: unknown | null;
  metaJson: unknown | null;
  def: string | null;
  dictionaryId: number | null;
}

export type ItemTreeNodeDto = {
  id: number;
  templateVersionId: number;
  type: string;
  parentId: number | null;
  eyeScope: EyeScope;
  label: string;
  seq: number;
  description: string | null;
  status: ItemStatus;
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
  dictionaryId?: number | null;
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
