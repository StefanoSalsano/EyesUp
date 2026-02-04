import { useInfiniteQuery } from '@tanstack/react-query';
import { Pagination, PaginationMeta, PatientResponseDto } from '@eyesup/contracts';
import { fetchPatientsApi } from '../api/patients.api';

const PAGE_SIZE = 20;
type QK = ['patients', number];

export function usePatients() {
  return useInfiniteQuery<Pagination<PatientResponseDto>, Error, Pagination<PatientResponseDto>, QK, number>({
    queryKey: ['patients', PAGE_SIZE] as QK,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPatientsApi(pageParam, PAGE_SIZE),
    getNextPageParam: (last) => {
      const m = last.meta;
      if (m.isLastPage) return undefined;
      return (
        (m as PaginationMeta).nextPage ??
        (m.currentPage < (m.pageCount ?? Infinity) ? m.currentPage + 1 : undefined)
      );
    },
  });
}
