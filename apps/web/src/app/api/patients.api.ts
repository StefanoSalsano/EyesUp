import { http } from './http/axios';
import { Pagination, PatientFiltersDto, PatientResponseDto, PatientConsentResponseDto } from '@eyesup/contracts';

export async function fetchPatientsApi(
  page: number,
  limit = 20,
  filters?: PatientFiltersDto,
): Promise<Pagination<PatientResponseDto>> {
  const res = await http.get<Pagination<PatientResponseDto>>('/patients', {
    params: { page, limit, ...filters },
  });
  return res.data;
}

export async function getPatientByIdApi(id: string): Promise<PatientResponseDto> {
  const res = await http.get<PatientResponseDto>(`/patients/${id}`);
  return res.data;
}

export type CreatePatientDto = Omit<PatientResponseDto, 'id'>;
export type UpdatePatientDto = Partial<CreatePatientDto>;

export async function createPatientApi(payload: CreatePatientDto): Promise<PatientResponseDto> {
  const res = await http.post<PatientResponseDto>('/patients', payload);
  return res.data;
}

export async function updatePatientApi(payload: UpdatePatientDto, id: string): Promise<PatientResponseDto> {
  const res = await http.patch(`/patients/${id}`, payload);
  return res.data;
}

export async function deletePatientApi(id: string): Promise<PatientResponseDto> {
  const res = await http.delete(`/patients/${id}`);
  return res.data;
}

export const checkFiscalCodeUniqueApi = async (fiscalCode: string): Promise<boolean> => {
  try {
    await http.get('/patients/checkDuplicateFiscalCode', {
      params: { fiscalCode },
    });
    return true;
  } catch {
    return false;
  }
};

export async function getPatientConsentsApi(patientId: string): Promise<PatientConsentResponseDto[]> {
  const res = await http.get<PatientConsentResponseDto[]>(`/patients/${patientId}/consents`);
  return res.data;
}

export async function uploadPatientConsentApi(
  patientId: string,
  type: string,
  file: File,
): Promise<PatientConsentResponseDto> {
  const formData = new FormData();
  formData.append('type', type);
  formData.append('file', file);
  const res = await http.post<PatientConsentResponseDto>(`/patients/${patientId}/consents/upload`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function deletePatientConsentApi(patientId: string, consentId: string): Promise<{ success: boolean }> {
  const res = await http.delete<{ success: boolean }>(`/patients/${patientId}/consents/${consentId}`);
  return res.data;
}
