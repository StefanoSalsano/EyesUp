export interface DiagnosticActivityFileResponseDto {
  id: number;
  diagnosticActivityId: number;
  filename: string;
  type: string;
  mimetype: string | null;
  path: string;
  size: number | null;
  createdAt: string;
  updatedAt: string;
}
