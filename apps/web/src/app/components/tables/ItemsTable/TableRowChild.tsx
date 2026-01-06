import { ItemTreeNodeDto } from '@eyesup/contracts';
import { TableCell, TableRow } from '@fe/app/components/ui/table';
import { TableRowList } from '@fe/app/components/tables/ItemsTable/TableRowList';
import React from 'react';

interface TableRowChildProps {
  item: ItemTreeNodeDto;
  level: number;
  isLast: boolean;
}

export function TableRowChild({ item, level, isLast }: TableRowChildProps) {
  switch (item.type) {
    case 'list':
      return <TableRowList key={item.id} item={item} paddingLeft={level * 16} border={isLast} />;
    default:
      return (
        <TableRow className={!isLast ? 'border-none' : ''}>
          <TableCell className="px-5 py-4 text-start sm:px-6">
            <span
              className="text-theme-sm block font-medium text-gray-800 dark:text-white/90"
              style={{ paddingLeft: level * 16 }}
            >
              {item.label}
            </span>
          </TableCell>
          <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
            {item.type}
          </TableCell>
          <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">...</TableCell>
        </TableRow>
      );
  }
}
