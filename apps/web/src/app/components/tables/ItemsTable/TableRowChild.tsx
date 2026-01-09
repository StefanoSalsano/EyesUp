import { ItemTreeNodeDto } from '@eyesup/contracts';
import React from 'react';
import { ItemListTable } from '@fe/app/components/tables/ItemsTable/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTable/ItemTextTable';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTable/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTable/ItemInputTable';

interface TableRowChildProps {
  item: ItemTreeNodeDto;
  level: number;
  isLast: boolean;
}

export function TableRowChild({ item }: TableRowChildProps) {
  return (
    <div className={'px-5'}>
      {item.type === 'list' && <ItemListTable key={item.id} item={item} isChild={true} />}
      {item.type === 'text' && <ItemTextTable key={item.id} item={item} isChild={true} />}
      {item.type === 'picker' && <ItemPickerTable key={item.id} item={item} isChild={true} />}
      {item.type === 'input' && <ItemInputTable key={item.id} item={item} isChild={true} />}
    </div>
  );
}
