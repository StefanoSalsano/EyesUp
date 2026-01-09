import { ItemTreeNodeDto } from '@eyesup/contracts';
import React, { useId } from 'react';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTable/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTable/ItemInputTable';
import { ItemRowRecursive } from '@fe/app/components/tables/ItemsTable/ItemRowRecursive';
import { ItemListTable } from '@fe/app/components/tables/ItemsTable/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTable/ItemTextTable';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
}

export default function ItemsTables({ items }: ItemTableProps) {
  const uid = useId();

  return (
    items.map((item) => {
        switch (item.type) {
          case 'father':
            return (
              <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3 pb-5">
                <div className="max-w-full overflow-x-auto space-y-6 overflow-y-hidden">
                  <ItemRowRecursive key={item.id} item={item} />
                </div>
              </div>
            )
          case 'list':
            return <ItemListTable key={item.id} item={item} />;
          case 'text':
            return <ItemTextTable key={item.id} item={item} />;
          case 'picker':
            return <ItemPickerTable key={item.id} item={item} />;
          case 'input':
          default:
            return <ItemInputTable key={item.id} item={item} />;
        }
      })
  );
}
