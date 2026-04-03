import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query';
import { DrugResponseDto, Pagination, PaginationMeta } from '@eyesup/contracts';
import { fetchDrugsApi } from '../api/drugs.api';

const PAGE_SIZE = 20;

export function useDrugs(filters?: { search?: string }) {
    return useInfiniteQuery<Pagination<DrugResponseDto>>({
        queryKey: ['drugs', PAGE_SIZE, filters],
        initialPageParam: 1,
        queryFn: ({ pageParam }) => fetchDrugsApi(pageParam as number, PAGE_SIZE, filters),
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
