import { ItemTreeNodeDto } from '@eyesup/contracts';
import { FatherAccordion } from '@fe/app/components/tables/ItemsTables/FatherAccordion';
import { ItemListTable } from '@fe/app/components/tables/ItemsTables/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTables/ItemTextTable';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTables/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTables/ItemInputTable';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
  openTables: boolean;
}

export default function ItemsTables({ items, openTables }: ItemTableProps) {
  return items.map((item) => {
    switch (item.type) {
      case 'father':
        return <FatherAccordion key={item.id} item={item} isOpen={openTables} />;
      case 'list':
        return <ItemListTable key={item.id} item={item} isOpen={openTables} />;
      case 'text':
        return <ItemTextTable key={item.id} item={item} isOpen={openTables} />;
      case 'picker':
        return <ItemPickerTable key={item.id} item={item} isOpen={openTables} />;
      case 'input':
      default:
        return <ItemInputTable key={item.id} item={item} isOpen={openTables} />;
    }
  });
}
