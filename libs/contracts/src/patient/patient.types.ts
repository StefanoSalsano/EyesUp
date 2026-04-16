export interface PatientResponseDto {
  id: number;
  name: string;
  surname: string;
  fiscalCode: string;
  gender: string;
  ethnicity: string;
  birthDate: string;
  birthPlace: string;
  email?: string;
  phoneCountry?: string;
  phoneMain?: string;
  formattedAddress?: string;
  info?: string;
}

export interface PatientFiltersDto {
  search?: string;
  hasDraftVisit?: boolean;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export enum ConsentType {
  PERSONAL_DATA = 'PERSONAL_DATA',
  CLINICAL_DATA = 'CLINICAL_DATA',
  RESEARCH = 'RESEARCH',
}

export interface PatientConsentResponseDto {
  id: number;
  patientId: number;
  type: ConsentType | string;
  filename: string;
  mimetype?: string | null;
  path: string;
  size?: number | null;
  createdAt: string;
  updatedAt: string;
}

