import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { itemsTreeApi } from '@fe/app/api/items.api';
import { ItemTreeResponseDto } from '@eyesup/contracts';

type QK = ['itemDefsTree', number, 'ACTIVE', string];

export function useItemTree(templateVersionId: number, label: string) {
  return useQuery<ItemTreeResponseDto, Error, ItemTreeResponseDto, QK>({
    queryKey: ['itemDefsTree', templateVersionId, 'ACTIVE', label],
    queryFn: () => itemsTreeApi(templateVersionId, label),
    enabled: !!templateVersionId,
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

