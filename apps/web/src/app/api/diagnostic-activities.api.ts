import {
  Pagination,
  DiagnosticActivityResponseDto,
  DiagnosticActivityFileResponseDto,
} from '@eyesup/contracts';
import { http } from '@fe/app/api/http/axios';

export async function fetchDiagnosticActivitiesApi(query: {
  patientId: number;
  page?: number;
  limit?: number;
}): Promise<Pagination<DiagnosticActivityResponseDto>> {
  const { patientId, page, limit } = query;
  const res = await http.get<Pagination<DiagnosticActivityResponseDto>>('/diagnostic-activities', {
    params: { patientId, page, limit },
  });
  return res.data;
}

export async function getDiagnosticActivityApi(
  id: string | number,
): Promise<DiagnosticActivityResponseDto> {
  const res = await http.get<DiagnosticActivityResponseDto>(`/diagnostic-activities/${id}`);
  return res.data;
}

export async function createDiagnosticActivityApi(
  data: Partial<DiagnosticActivityResponseDto>,
): Promise<DiagnosticActivityResponseDto> {
  const res = await http.post<DiagnosticActivityResponseDto>('/diagnostic-activities', data);
  return res.data;
}

export async function updateDiagnosticActivityApi(
  id: string | number,
  data: Partial<DiagnosticActivityResponseDto>,
): Promise<DiagnosticActivityResponseDto> {
  const res = await http.patch<DiagnosticActivityResponseDto>(`/diagnostic-activities/${id}`, data);
  return res.data;
}

export async function deleteDiagnosticActivityApi(
  id: string | number,
): Promise<DiagnosticActivityResponseDto> {
  const res = await http.delete<DiagnosticActivityResponseDto>(`/diagnostic-activities/${id}`);
  return res.data;
}

export async function getDiagnosticActivityFilesApi(
  id: string | number,
): Promise<DiagnosticActivityFileResponseDto[]> {
  const res = await http.get<DiagnosticActivityFileResponseDto[]>(`/diagnostic-activities/${id}/files`);
  return res.data;
}

export async function uploadDiagnosticActivityFilesApi(
  id: string | number,
  files: File[],
): Promise<DiagnosticActivityFileResponseDto[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const res = await http.post<DiagnosticActivityFileResponseDto[]>(
    `/diagnostic-activities/${id}/files`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return res.data;
}

export async function deleteDiagnosticActivityFileApi(
  activityId: string | number,
  fileId: number,
): Promise<{ success: boolean }> {
  const res = await http.delete<{ success: boolean }>(
    `/diagnostic-activities/${activityId}/files/${fileId}`,
  );
  return res.data;
}
