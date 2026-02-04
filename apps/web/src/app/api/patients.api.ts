import { http } from './http/axios';
import { Pagination, PatientResponseDto } from '@eyesup/contracts';

export async function fetchPatientsApi(page: number, limit = 20): Promise<Pagination<PatientResponseDto>> {
  const res = await http.get<Pagination<PatientResponseDto>>('/patients', {
    params: { page, limit },
  });
  return res.data;
}

export async function getPatientByIdApi(id: string): Promise<PatientResponseDto> {
  const res = await http.get<PatientResponseDto>(`/patients/${id}`);
  return res.data;
}

export async function createPatientApi(payload: any): Promise<PatientResponseDto> {
  const res = await http.post<PatientResponseDto>('/patients', payload);
  return res.data;
}

export async function updatePatientApi(payload: any, id: string): Promise<PatientResponseDto> {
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
    })
    return true;
  } catch {
    return false;
  }
};
