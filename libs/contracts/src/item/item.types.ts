import { EyeScope, ItemStatus } from './item.enum';

export interface ValueDefDto {
  id: number;
  itemDefId: number;
  legacyId: number;
  code: string;
  label: string;
  seq: number;
  type: string;

  min: number | null;
  max: number | null;
  interval: number | null;
  dataJson: any | null;
  def: string | null;

  dictionaryId: number | null;
}

export type ItemTreeNodeDto = {
  id: number;
  templateVersionId: number;
  type: string;
  parentId: number | null;
  eyeScope: EyeScope;
  code: string;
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
