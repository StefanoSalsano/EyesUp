import { http } from './http/axios';
import { TreatmentTypeResponseDto, Pagination, CreateTreatmentTypeDto, UpdateTreatmentTypeDto } from '@eyesup/contracts';

export async function fetchTreatmentTypesApi(
  page: number,
  limit = 20,
  filters?: { search?: string },
): Promise<Pagination<TreatmentTypeResponseDto>> {
  const res = await http.get<Pagination<TreatmentTypeResponseDto>>('/treatment-types', {
    params: { page, limit, ...filters },
  });
  return res.data;
}

export async function getTreatmentTypeByIdApi(id: string): Promise<TreatmentTypeResponseDto> {
  const res = await http.get<TreatmentTypeResponseDto>(`/treatment-types/${id}`);
  return res.data;
}

export async function createTreatmentTypeApi(payload: CreateTreatmentTypeDto): Promise<TreatmentTypeResponseDto> {
  const res = await http.post<TreatmentTypeResponseDto>('/treatment-types', payload);
  return res.data;
}

export async function updateTreatmentTypeApi(payload: UpdateTreatmentTypeDto, id: string): Promise<TreatmentTypeResponseDto> {
  const res = await http.patch<TreatmentTypeResponseDto>(`/treatment-types/${id}`, payload);
  return res.data;
}

export async function deleteTreatmentTypeApi(id: string): Promise<TreatmentTypeResponseDto> {
  const res = await http.delete<TreatmentTypeResponseDto>(`/treatment-types/${id}`);
  return res.data;
}
