import { http } from './http/axios';
import { Pagination, PatientPublic } from '@eyesup/contracts';

export async function fetchPatients(page: number, limit = 20): Promise<Pagination<PatientPublic>> {
  const res = await http.get<Pagination<PatientPublic>>("/patients", {
    params: { page, limit },
  });
  return res.data;
}

export const checkFiscalCodeUnique = async (fiscalCode: string): Promise<boolean> => {
  try {
    await http.get('/patients/checkDuplicateFiscalCode/', {
      params: { fiscalCode },
    })
    return true;
  } catch {
    return false;
  }
};
