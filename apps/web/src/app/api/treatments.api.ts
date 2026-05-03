import {
  Pagination,
  TreatmentResponseDto,
  TreatmentFileResponseDto,
} from '@eyesup/contracts';
import { http } from '@fe/app/api/http/axios';

export async function fetchTreatmentsApi(query: { patientId: number; page?: number; limit?: number }): Promise<Pagination<TreatmentResponseDto>> {
  const { patientId, page, limit } = query;
  const res = await http.get<Pagination<TreatmentResponseDto>>('/treatments', {
    params: {
      patientId,
      page,
      limit,
    },
  });
  return res.data;
}

export async function getTreatmentApi(id: string | number): Promise<TreatmentResponseDto> {
  const res = await http.get<TreatmentResponseDto>(`/treatments/${id}`);
  return res.data;
}

export async function deleteTreatmentApi(id: string | number): Promise<TreatmentResponseDto> {
  const res = await http.delete<TreatmentResponseDto>(`/treatments/${id}`);
  return res.data;
}

export async function createTreatmentApi(
  data: Partial<TreatmentResponseDto>
): Promise<TreatmentResponseDto> {
  const res = await http.post<TreatmentResponseDto>('/treatments', data);
  return res.data;
}

export async function updateTreatmentApi(
  id: string,
  data: Partial<TreatmentResponseDto>
): Promise<TreatmentResponseDto> {
  const res = await http.patch<TreatmentResponseDto>(`/treatments/${id}`, data);
  return res.data;
}

export async function getTreatmentFilesApi(id: string | number): Promise<TreatmentFileResponseDto[]> {
  const res = await http.get<TreatmentFileResponseDto[]>(`/treatments/${id}/files`);
  return res.data;
}

export async function uploadTreatmentFilesApi(
  id: string | number,
  files: File[]
): Promise<TreatmentFileResponseDto[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  const res = await http.post<TreatmentFileResponseDto[]>(`/treatments/${id}/files`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

export async function deleteTreatmentFileApi(
  treatmentId: string | number,
  fileId: number
): Promise<{ success: boolean }> {
  const res = await http.delete<{ success: boolean }>(`/treatments/${treatmentId}/files/${fileId}`);
  return res.data;
}
