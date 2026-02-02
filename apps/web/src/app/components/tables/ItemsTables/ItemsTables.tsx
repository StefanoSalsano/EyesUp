import { ItemTreeNodeDto } from '@eyesup/contracts';
import { FatherAccordion } from '@fe/app/components/tables/ItemsTables/FatherAccordion';
import { ItemListTable } from '@fe/app/components/tables/ItemsTables/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTables/ItemTextTable';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTables/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTables/ItemInputTable';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
  openTables: boolean;
  isValueFilterActive?: boolean;
}

export default function ItemsTables({ items, openTables, isValueFilterActive }: ItemTableProps) {
  return items.map((item) => {
    // Rule 1: se cerco VALUE, tutto APERTO.
    // Rule 2/4: se cerco ITEM (padre/figlio), PADRE APERTO.
    // Rule 5: se cerco ITEM (non padre), CHIUSO.
    const isFather = item.type === 'father';
    const shouldOpen = isValueFilterActive ? true : isFather ? openTables : false;

    switch (item.type) {
      case 'father':
        return <FatherAccordion key={item.id} item={item} isOpen={shouldOpen} />;
      case 'list':
        return <ItemListTable key={item.id} item={item} isOpen={shouldOpen} />;
      case 'text':
        return <ItemTextTable key={item.id} item={item} isOpen={shouldOpen} />;
      case 'picker':
        return <ItemPickerTable key={item.id} item={item} isOpen={shouldOpen} />;
      case 'input':
      default:
        return <ItemInputTable key={item.id} item={item} isOpen={shouldOpen} />;
    }
  });
}
