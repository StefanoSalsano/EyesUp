import { useInfiniteQuery } from '@tanstack/react-query';
import { ItemTreeNodeDto, Pagination, PaginationMeta } from '@eyesup/contracts';
import { fetchItemsApi } from '../api/items.api';

const PAGE_SIZE = 100;
type QK = ['items', number];

export function useItems() {
  return useInfiniteQuery<Pagination<ItemTreeNodeDto>, Error, Pagination<ItemTreeNodeDto>, QK, number>({
    queryKey: ['items', PAGE_SIZE] as QK,
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchItemsApi(pageParam, PAGE_SIZE),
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
