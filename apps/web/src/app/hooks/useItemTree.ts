import { useQuery } from '@tanstack/react-query';
import { itemsTreeApi } from '@fe/app/api/items.api';
import { ItemTreeResponseDto } from '@eyesup/contracts';

type QK = ['itemDefsTree', number, 'ACTIVE'];

export function useItemTree(templateVersionId: number) {
  return useQuery<ItemTreeResponseDto, Error, ItemTreeResponseDto, QK>({
    queryKey: ['itemDefsTree', templateVersionId, 'ACTIVE'],
    queryFn: () => itemsTreeApi(templateVersionId),
    enabled: !!templateVersionId,
    staleTime: 5 * 60 * 1000,
  });
}
