import { ItemResponse, ItemTreeResponseDto, Pagination } from '@eyesup/contracts';
import { http } from './http/axios';

export async function fetchItemsApi(page: number, limit = 20): Promise<Pagination<ItemResponse>> {
  const res = await http.get<Pagination<ItemResponse>>('/items', {
    params: { page, limit },
  });
  return res.data;
}

export async function itemsTreeApi(templateVersionId: number): Promise<ItemTreeResponseDto> {
  const res = await http.get<ItemTreeResponseDto>('/items/tree', {
    params: { templateVersionId, status: 'ACTIVE' },
  });
  return res.data;
}
