export interface PaginationMeta {
  currentPage: number;
  isFirstPage: boolean;
  isLastPage: boolean;
  previousPage: number;
  nextPage: number;
  pageCount?: number;
  totalCount?: number;
}

export interface Pagination<T> {
  data: T[];
  meta: PaginationMeta;
}
