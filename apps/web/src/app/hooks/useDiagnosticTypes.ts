import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchDiagnosticTypesApi, getDiagnosticTypeByIdApi } from '../api/diagnostic-types.api';

export function useDiagnosticTypes(filters?: { search?: string }) {
  return useInfiniteQuery({
    queryKey: ['diagnostic-types', filters],
    queryFn: ({ pageParam = 1 }) => fetchDiagnosticTypesApi(pageParam, 20, filters),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      if (!lastPage || !lastPage.meta) {
        return undefined;
      }
      return !lastPage.meta.isLastPage ? lastPage.meta.currentPage + 1 : undefined;
    },
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDiagnosticTypeDetail(id?: string) {
  return useQuery({
    queryKey: ['diagnostic-type', id],
    queryFn: () => getDiagnosticTypeByIdApi(id as string),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
