import { EyeScope, ItemStatus } from './item.enum';

export interface ItemResponse {
  id: number;
  templateVersionId: number;
  type: string;
  parentId: number;
  eyeScope: EyeScope;
  code: string;
  label: string;
  seq: number;
  description: string;
  status: ItemStatus;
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
};

export type ItemTreeResponseDto = {
  templateVersionId: number;
  items: ItemTreeNodeDto[]; // roots
};
