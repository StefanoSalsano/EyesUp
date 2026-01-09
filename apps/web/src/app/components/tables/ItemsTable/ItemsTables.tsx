import { ItemTreeNodeDto } from '@eyesup/contracts';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTable/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTable/ItemInputTable';
import { ItemListTable } from '@fe/app/components/tables/ItemsTable/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTable/ItemTextTable';
import { FatherAccordion } from '@fe/app/components/tables/ItemsTable/FatherAccordion';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
}

export default function ItemsTables({ items }: ItemTableProps) {
  return items.map((item) => {
    switch (item.type) {
      case 'father':
        return <FatherAccordion key={item.id} item={item} />;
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
  });
}
