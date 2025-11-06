import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchPatients } from '../api/patients.api';
import { Pagination, PaginationMeta, PatientPublic } from '@eyesup/contracts';

const PAGE_SIZE = 20;
type QK = ['patients', number];

export function usePatients() {
  return useInfiniteQuery<
    Pagination<PatientPublic>,
    Error,
    Pagination<PatientPublic>,
    QK,
    number
  >({
    queryKey: ['patients', PAGE_SIZE] as QK,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchPatients(pageParam, PAGE_SIZE),
    getNextPageParam: (last) => {
      const m = last.meta;
      if (m.isLastPage) return undefined;
      return (m as PaginationMeta).nextPage ?? (m.currentPage < (m.pageCount ?? Infinity) ? m.currentPage + 1 : undefined);
    },
  });
}
