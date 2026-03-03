import { ItemTreeResponseDto } from '../item/item.types';
import { ClinicalValueResponseDto } from './clinical-value.dto';
import { VisitStatus } from './visit.enum';

export class VisitResponseDto {
  id!: number;
  patientId!: number;
  templateVersionId?: number | null;
  date!: string; // ISO date string
  status!: VisitStatus;
  createdAt!: string;
  updatedAt!: string;
  closedBy?: string | null;
}

export class VisitListQueryDto {
  page?: number = 1;
  limit?: number = 20;
  patientId!: number;
}

export class VisitDetailsResponseDto {
  visit!: VisitResponseDto;
  template!: ItemTreeResponseDto;
  values!: ClinicalValueResponseDto[];
}
