export interface DiagnosticTypeResponseDto {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDiagnosticTypeDto {
  name: string;
}

export interface UpdateDiagnosticTypeDto {
  name?: string;
}
