export interface PaginationMeta {
  isFirstPage: boolean;
  isLastPage: boolean;
  currentPage: number;
  previousPage: number | null;
  nextPage: number;
  pageCount?: number;
  totalCount?: number;
}

export interface Pagination<T> {
  data: T[];
  meta: PaginationMeta;
}
