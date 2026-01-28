import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { itemsTreeApi } from '@fe/app/api/items.api';
import { ItemTreeResponseDto } from '@eyesup/contracts';

type QK = ['itemDefsTree', number, 'ACTIVE', string, string];

export function useItemTree(
  templateVersionId: number,
  filters: { itemLabel: string; valueLabel: string },
) {
  return useQuery<ItemTreeResponseDto, Error, ItemTreeResponseDto, QK>({
    queryKey: [
      'itemDefsTree',
      templateVersionId,
      'ACTIVE',
      filters.itemLabel,
      filters.valueLabel,
    ],
    queryFn: () => itemsTreeApi(templateVersionId, filters),
    enabled: !!templateVersionId,
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

