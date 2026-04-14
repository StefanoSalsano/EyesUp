export interface TreatmentFileResponseDto {
  id: number;
  treatmentId: number;
  filename: string;
  type: string;
  mimetype: string | null;
  path: string;
  size: number | null;
  createdAt: string;
  updatedAt: string;
}
