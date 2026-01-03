import { EyeScope, ItemStatus } from '@prisma/client';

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
