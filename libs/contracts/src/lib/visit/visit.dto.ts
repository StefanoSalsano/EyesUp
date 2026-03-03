export class VisitResponseDto {
  id!: number;
  patientId!: number;
  templateVersionId?: number | null;
  date!: string; // ISO date string
  status?: string | null;
  createdAt!: string;
  updatedAt!: string;
}

export class VisitListQueryDto {
  page?: number = 1;
  limit?: number = 20;
  patientId!: number;
}
