import { ItemTreeNodeDto, ItemTreeResponseDto, Pagination } from '@eyesup/contracts';
import { http } from './http/axios';

export async function fetchItemsApi(page: number, limit = 20): Promise<Pagination<ItemTreeNodeDto>> {
  const res = await http.get<Pagination<ItemTreeNodeDto>>('/items', {
    params: { page, limit },
  });
  return res.data;
}

export async function itemsTreeApi(templateVersionId: number, label?: string): Promise<ItemTreeResponseDto> {
  const res = await http.get<ItemTreeResponseDto>('/items/tree', {
    params: { templateVersionId, status: 'ACTIVE', ...(label?.trim() ? { label: label.trim() } : {}) },
  });
  return res.data;
}

export async function createNewItemApi(item: object): Promise<ItemTreeResponseDto> {
  const res = await http.post<ItemTreeResponseDto>('/items', item);
  return res.data;
}

export async function getItemByIdApi(id: string): Promise<ItemTreeResponseDto> {
  const res = await http.get<ItemTreeResponseDto>(`/items/${id}`);
  return res.data;
}

export async function updateItemApi(id: string, item: object): Promise<ItemTreeResponseDto> {
  const res = await http.patch<ItemTreeResponseDto>(`/items/${id}`, item);
  return res.data;
}

export async function deleteItemApi(id: string): Promise<ItemTreeResponseDto> {
  const res = await http.delete<ItemTreeResponseDto>(`/items/${id}`);
  return res.data;
}
