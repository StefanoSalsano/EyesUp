import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { Pagination, PaginationMeta, PatientResponseDto } from '@eyesup/contracts';
import { fetchPatientsApi } from '../api/patients.api';

const PAGE_SIZE = 20;

export function usePatients(filters?: {
  search?: string;
  hasDraftVisit?: boolean;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  return useInfiniteQuery<Pagination<PatientResponseDto>>({
    queryKey: ['patients', PAGE_SIZE, filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPatientsApi(pageParam as number, PAGE_SIZE, filters),
    getNextPageParam: (last) => {
      const m = last.meta;
      if (m.isLastPage) return undefined;
      return (
        (m as PaginationMeta).nextPage ??
        (m.currentPage < (m.pageCount ?? Infinity) ? m.currentPage + 1 : undefined)
      );
    },
    placeholderData: keepPreviousData,
  });
}
