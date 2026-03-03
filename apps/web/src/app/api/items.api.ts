import {
  CreateItemDto,
  UpdateItemDto,
  ItemTreeNodeDto,
  ItemTreeResponseDto,
  Pagination,
} from '@eyesup/contracts';
import { http } from './http/axios';

export async function fetchItemsApi(page: number, limit = 20): Promise<Pagination<ItemTreeNodeDto>> {
  const res = await http.get<Pagination<ItemTreeNodeDto>>('/items', {
    params: { page, limit },
  });
  return res.data;
}

export async function itemsTreeApi(
  templateVersionId: number,
  filters: { itemLabel?: string; valueLabel?: string },
): Promise<ItemTreeResponseDto> {
  const res = await http.get<ItemTreeResponseDto>('/items/tree', {
    params: {
      templateVersionId,
      status: 'ACTIVE',
      ...(filters.itemLabel?.trim() ? { itemLabel: filters.itemLabel.trim() } : {}),
      ...(filters.valueLabel?.trim() ? { valueLabel: filters.valueLabel.trim() } : {}),
    },
  });
  return res.data;
}

export async function createNewItemApi(item: CreateItemDto): Promise<ItemTreeNodeDto> {
  const res = await http.post<ItemTreeNodeDto>('/items', item);
  return res.data;
}

export async function getItemByIdApi(id: string): Promise<ItemTreeNodeDto> {
  const res = await http.get<ItemTreeNodeDto>(`/items/${id}`);
  return res.data;
}

export async function updateItemApi(id: string, item: UpdateItemDto): Promise<ItemTreeNodeDto> {
  const res = await http.patch<ItemTreeNodeDto>(`/items/${id}`, item);
  return res.data;
}

export async function deleteItemApi(id: string): Promise<ItemTreeNodeDto> {
  const res = await http.delete<ItemTreeNodeDto>(`/items/${id}`);
  return res.data;
}

export async function reorderItemsApi(ids: number[]): Promise<void> {
  await http.post('/items/reorder', { ids });
}
