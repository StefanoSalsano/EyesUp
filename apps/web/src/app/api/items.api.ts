import { ItemResponse, Pagination } from '@eyesup/contracts';
import { http } from './http/axios';

export async function fetchItemsApi(page: number, limit = 20): Promise<Pagination<ItemResponse>> {
  const res = await http.get<Pagination<ItemResponse>>('/items', {
    params: { page, limit },
  });
  return res.data;
}
