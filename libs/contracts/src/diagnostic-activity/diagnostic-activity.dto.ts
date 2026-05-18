import { EyeSide } from '../item/item.enum';
import { DiagnosticActivityFileResponseDto } from './diagnostic-activity-file.dto';
import { DiagnosticTypeResponseDto } from '../diagnostic-type/diagnostic-type.dto';

export interface DiagnosticActivityResponseDto {
  id: number;
  patientId: number;
  typeId: number | null;
  diagnosticType?: DiagnosticTypeResponseDto | null;
  // Snapshot del tipo diagnostico — preservato anche dopo la cancellazione del DiagnosticType
  diagnosticTypeName: string | null;
  // true se typeId==null ma diagnosticTypeName!=null (tipo era presente, poi eliminato)
  typeDeleted: boolean;
  date: string | null;
  eye: EyeSide;
  operator: string | null;
  report: string | null;
  createdAt: string;
  updatedAt: string;
  files?: DiagnosticActivityFileResponseDto[];
}
