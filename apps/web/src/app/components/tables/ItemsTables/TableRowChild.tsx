import { ItemTreeNodeDto } from '@eyesup/contracts';
import React from 'react';
import { ItemListTable } from '@fe/app/components/tables/ItemsTables/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTables/ItemTextTable';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTables/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTables/ItemInputTable';

interface TableRowChildProps {
  item: ItemTreeNodeDto;
  level: number;
  isLast: boolean;
}


export function TableRowChild({ item, isOpen = false }: TableRowChildProps & { isOpen?: boolean }) {
  return (
    <div className={'px-5'}>
      {item.type === 'list' && <ItemListTable key={item.id} item={item} isChild={true} isOpen={isOpen} />}
      {item.type === 'text' && <ItemTextTable key={item.id} item={item} isChild={true} isOpen={isOpen} />}
      {item.type === 'picker' && <ItemPickerTable key={item.id} item={item} isChild={true} isOpen={isOpen} />}
      {item.type === 'input' && <ItemInputTable key={item.id} item={item} isChild={true} isOpen={isOpen} />}
    </div>
  );
}

