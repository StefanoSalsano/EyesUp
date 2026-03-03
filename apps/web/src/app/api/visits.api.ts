import { Pagination, VisitResponseDto, VisitListQueryDto, VisitFileResponseDto } from '@eyesup/contracts';
import { http } from '@fe/app/api/http/axios';

export async function fetchVisitsApi(query: VisitListQueryDto): Promise<Pagination<VisitResponseDto>> {
  const { patientId, page, limit } = query;
  const res = await http.get<Pagination<VisitResponseDto>>('/visits', {
    params: {
      patientId,
      page,
      limit,
    },
  });
  return res.data;
}

export async function getVisitByIdApi(id: string): Promise<VisitResponseDto> {
  const res = await http.get<VisitResponseDto>(`/visits/${id}`);
  return res.data;
}

export async function createVisitApi(data: {
  patientId: number;
  date: string;
  status?: string;
  values?: { valueDefId: number; value: string | number | boolean; eye?: string }[];
}): Promise<VisitResponseDto> {
  const res = await http.post<VisitResponseDto>('/visits', data);
  return res.data;
}

export async function updateVisitApi(
  id: string,
  data: {
    date?: string;
    status?: string;
    values?: { valueDefId: number; value: string | number | boolean; eye?: string }[];
  },
): Promise<VisitResponseDto> {
  const res = await http.patch<VisitResponseDto>(`/visits/${id}`, data);
  return res.data;
}

export async function getLatestTemplateApi(): Promise<{ id: number }> {
  const res = await http.get<{ id: number }>('/visits/templates/latest');
  return res.data;
}

export async function getVisitFilesApi(id: string | number): Promise<VisitFileResponseDto[]> {
  const res = await http.get<VisitFileResponseDto[]>(`/visits/${id}/files`);
  return res.data;
}

export async function uploadVisitFilesApi(id: string | number, files: File[]): Promise<VisitFileResponseDto[]> {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));

  const res = await http.post<VisitFileResponseDto[]>(`/visits/${id}/files`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data;
}

export async function deleteVisitFileApi(id: string | number, fileId: string | number): Promise<{ success: boolean }> {
  const res = await http.delete<{ success: boolean }>(`/visits/${id}/files/${fileId}`);
  return res.data;
}
