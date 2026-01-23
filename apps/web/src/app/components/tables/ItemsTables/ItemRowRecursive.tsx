import React from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { FatherAccordion } from '@fe/app/components/tables/ItemsTables/FatherAccordion';
import { TableRowChild } from '@fe/app/components/tables/ItemsTables/TableRowChild';

type Props = {
  item: ItemTreeNodeDto;
  level?: number;
  isLast?: boolean;
};

export function ItemRowRecursive({ item, level = 0, isLast = true }: Props) {
  const isFather = item.type === 'father';

  // ✅ father -> accordion (anche annidato)
  if (isFather) {
    return <FatherAccordion item={item} level={level} />;
  }

  // ✅ non-father -> riga normale (come prima)
  return <TableRowChild item={item} level={level} isLast={isLast} />;
}
