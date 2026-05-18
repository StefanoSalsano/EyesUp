import { http } from './http/axios';
import { DiagnosticTypeResponseDto, Pagination, CreateDiagnosticTypeDto, UpdateDiagnosticTypeDto } from '@eyesup/contracts';

export async function fetchDiagnosticTypesApi(
  page: number,
  limit = 20,
  filters?: { search?: string },
): Promise<Pagination<DiagnosticTypeResponseDto>> {
  const res = await http.get<Pagination<DiagnosticTypeResponseDto>>('/diagnostic-types', {
    params: { page, limit, ...filters },
  });
  return res.data;
}

export async function getDiagnosticTypeByIdApi(id: string): Promise<DiagnosticTypeResponseDto> {
  const res = await http.get<DiagnosticTypeResponseDto>(`/diagnostic-types/${id}`);
  return res.data;
}

export async function createDiagnosticTypeApi(payload: CreateDiagnosticTypeDto): Promise<DiagnosticTypeResponseDto> {
  const res = await http.post<DiagnosticTypeResponseDto>('/diagnostic-types', payload);
  return res.data;
}

export async function updateDiagnosticTypeApi(payload: UpdateDiagnosticTypeDto, id: string): Promise<DiagnosticTypeResponseDto> {
  const res = await http.patch<DiagnosticTypeResponseDto>(`/diagnostic-types/${id}`, payload);
  return res.data;
}

export async function deleteDiagnosticTypeApi(id: string): Promise<DiagnosticTypeResponseDto> {
  const res = await http.delete<DiagnosticTypeResponseDto>(`/diagnostic-types/${id}`);
  return res.data;
}
