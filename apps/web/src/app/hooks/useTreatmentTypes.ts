import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchTreatmentTypesApi, getTreatmentTypeByIdApi } from '../api/treatment-types.api';

export function useTreatmentTypes(filters?: { search?: string }) {
  return useInfiniteQuery({
    queryKey: ['treatment-types', filters],
    queryFn: ({ pageParam = 1 }) => fetchTreatmentTypesApi(pageParam, 20, filters),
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

export function useTreatmentTypeDetail(id?: string) {
  return useQuery({
    queryKey: ['treatment-type', id],
    queryFn: () => getTreatmentTypeByIdApi(id as string),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
  });
}
