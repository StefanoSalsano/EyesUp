import { EyeSide } from '../item/item.enum';

export class ClinicalValueResponseDto {
  id!: string; // BigInt serialized as string
  visitId!: number;
  patientId!: number;
  valueDefId!: number;
  eye!: EyeSide;
  valBool?: boolean | null;
  valNum?: number | null;
  valText?: string | null;
  isPersistent?: boolean | null; // Included when fetching from a visit with valueDef details
  code?: string | null; // The invariant code used for mapping values between template versions
  createdAt!: string; // ISO date string
  updatedAt!: string; // ISO date string
}
