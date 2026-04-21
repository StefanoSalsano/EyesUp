export interface TreatmentTypeResponseDto {
  id: number;
  name: string;
  hasDrug: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTreatmentTypeDto {
  name: string;
  hasDrug?: boolean;
}

export interface UpdateTreatmentTypeDto {
  name?: string;
  hasDrug?: boolean;
}
