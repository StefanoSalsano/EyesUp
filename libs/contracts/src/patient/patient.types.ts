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
