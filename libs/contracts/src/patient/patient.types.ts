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
