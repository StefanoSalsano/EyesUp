import { PatientResponseDto } from '@eyesup/contracts';
import { http } from './http/axios';

export interface AuditSearchResult {
  id: number;
  label: string;
  listLabel?: string;
  fatherLabel?: string;
}

export interface AuditQueryResponse {
  data: PatientResponseDto[];
  meta: {
    totalCount: number;
    pageCount: number;
    currentPage: number;
    isFirstPage: boolean;
    isLastPage: boolean;
    previousPage: number | null;
    nextPage: number | null;
  };
}

export const searchAuditValuesApi = async (q?: string, excludedIds?: number[]): Promise<AuditSearchResult[]> => {
  const { data } = await http.get<AuditSearchResult[]>('/audit/search-values', {
    params: { 
      q, 
      excludedIds: excludedIds && excludedIds.length > 0 ? excludedIds.join(',') : undefined 
    },
  });
  return data;
};

export const queryAuditPatientsApi = async (valueDefIds: number[], page = 1, limit = 20): Promise<AuditQueryResponse> => {
  const { data } = await http.post<AuditQueryResponse>(
    '/audit/query',
    { valueDefIds },
    {
      params: { page, limit },
    },
  );
  return data;
};

export const exportAuditCsvApi = async (valueDefIds: number[]): Promise<void> => {
  const response = await http.post(
    '/audit/export',
    { valueDefIds },
    {
      responseType: 'blob',
    },
  );

  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `audit_export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
