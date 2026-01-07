import { ItemTreeNodeDto } from '@eyesup/contracts';
import React from 'react';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTable/ItemPickerTable';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
}

export default function ItemsTables({ items }: ItemTableProps) {
  return (
    items.map((item) => {
        switch (item.type) {
          // case 'father':
          //   return <ItemRowRecursive key={item.id} node={item} />;
          // case 'list':
          //   return <ItemListTable key={item.id} item={item} />;
          // case 'text':
          //   return <ItemTextTable key={item.id} item={item} />;
          case 'picker':
            return <ItemPickerTable key={item.id} item={item} />;
          // return <TableRowList key={item.id} item={item} />;
          // default:
          //   return (
          //     <TableRow key={item.id}>
          //       <TableCell className="px-5 py-4 text-start sm:px-6">
          //         <span className="text-theme-sm block font-medium text-gray-800 dark:text-white/90">
          //           {item.label}
          //         </span>
          //       </TableCell>
          //       <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
          //         {item.type}
          //       </TableCell>
          //       <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">
          //         ...
          //       </TableCell>
          //     </TableRow>
          //   );
        }
      })
  );
}
