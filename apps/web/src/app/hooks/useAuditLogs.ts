import { useInfiniteQuery } from '@tanstack/react-query';
import { getAuditLogsApi } from '../api/audit-logs.api';
import { AuditLogResponseDto, Pagination } from '@eyesup/contracts';

export const useAuditLogs = () => {
  return useInfiniteQuery<Pagination<AuditLogResponseDto>, Error>({
    queryKey: ['audit-logs'],
    queryFn: async ({ pageParam = 1 }) => {
      return await getAuditLogsApi({ page: pageParam as number, limit: 30 });
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.meta && lastPage.meta.currentPage < (lastPage.meta.pageCount ?? 0)) {
        return lastPage.meta.currentPage + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
    refetchOnMount: 'always',
    staleTime: 0,
  });
};
