import { EyeSide } from '../item/item.enum';
import { TreatmentFileResponseDto } from './treatment-file.dto';
import { DrugResponseDto } from '../drug/drug.types';
import { TreatmentType } from './treatment.enum';

export interface TreatmentResponseDto {
  id: number;
  patientId: number;
  drugId: number | null;
  drug?: DrugResponseDto | null;
  // Snapshot del farmaco — preservati anche dopo la cancellazione del Drug
  drugName: string | null;
  drugBrand: string | null;
  // true se drugId==null ma drugName!=null (farmaco era presente, poi eliminato)
  drugDeleted: boolean;
  type: TreatmentType | null;
  date: string | null;
  eye: EyeSide;
  surgeon: string | null;
  expirationDate: string | null;
  lot: string | null;
  complications: string | null;
  notes: string | null;
  untreated: boolean;
  missing: boolean;
  createdAt: string;
  updatedAt: string;
  files?: TreatmentFileResponseDto[];
}
