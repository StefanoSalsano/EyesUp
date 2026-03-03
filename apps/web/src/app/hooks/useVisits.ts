import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchVisitsApi } from '../api/visits.api';
import { Pagination, VisitResponseDto } from '@eyesup/contracts';

interface UseVisitsProps {
  patientId: number;
  limit?: number;
  enabled?: boolean;
}

export function useVisits({ patientId, limit = 20, enabled = true }: UseVisitsProps) {
  return useInfiniteQuery<Pagination<VisitResponseDto>, Error>({
    queryKey: ['visits', patientId, limit],
    queryFn: ({ pageParam = 1 }) =>
      fetchVisitsApi({
        patientId,
        page: pageParam as number,
        limit,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: Pagination<VisitResponseDto>) => {
      // Assuming 'nextPage' is present in meta and > currentPage if there are more pages
      // Adjust based on your actual Pagination meta structure.
      // Usually: if currentPage < pageCount, return currentPage + 1
      const { currentPage, pageCount } = lastPage.meta;
      if (pageCount && currentPage < pageCount) {
        return currentPage + 1;
      }
      return undefined;
    },
    enabled: !!patientId && enabled,
  });
}
