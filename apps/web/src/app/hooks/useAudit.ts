import { useQuery, useMutation, keepPreviousData } from '@tanstack/react-query';
import { searchAuditValuesApi, queryAuditPatientsApi, exportAuditCsvApi } from '../api/audit.api';

export const useAuditSearch = (q: string, excludedIds: number[]) => {
  return useQuery({
    queryKey: ['audit-search', q, excludedIds],
    queryFn: () => searchAuditValuesApi(q, excludedIds),
    enabled: true,
  });
};

export const useAuditPatients = (valueDefIds: number[], page: number, limit: number) => {
  return useQuery({
    queryKey: ['audit-patients', valueDefIds, page, limit],
    queryFn: () => queryAuditPatientsApi(valueDefIds, page, limit),
    placeholderData: keepPreviousData,
  });
};

export const useAuditExport = () => {
  return useMutation({
    mutationFn: (valueDefIds: number[]) => exportAuditCsvApi(valueDefIds),
  });
};
