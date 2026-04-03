import { ItemTreeNodeDto } from '@eyesup/contracts';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { FatherAccordion } from '@fe/app/components/tables/ItemsTables/FatherAccordion';
import { ItemListTable } from '@fe/app/components/tables/ItemsTables/ItemListTable';
import { ItemTextTable } from '@fe/app/components/tables/ItemsTables/ItemTextTable';
import { ItemPickerTable } from '@fe/app/components/tables/ItemsTables/ItemPickerTable';
import { ItemInputTable } from '@fe/app/components/tables/ItemsTables/ItemInputTable';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SortableItemWrapper } from '@fe/app/components/tables/ItemsTables/SortableItemWrapper';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
  openTables: boolean;
  isValueFilterActive?: boolean;
  isReorderMode?: boolean;
}

export default function ItemsTables({
  items,
  openTables,
  isValueFilterActive,
  isReorderMode = false,
}: ItemTableProps) {
  const content = items.map((item) => {
    // Rule 1: se cerco VALUE, tutto APERTO.
    // Rule 2/4: se cerco ITEM (padre/figlio), PADRE APERTO.
    // Rule 5: se cerco ITEM (non padre), CHIUSO.
    const isFather = item.type === 'father';
    const shouldOpen = isValueFilterActive ? true : isFather ? openTables : false;

    // Se siamo in reorder mode, non apriamo nulla (o forziamo chiuso)
    const isOpen = isReorderMode ? false : shouldOpen;

    const renderItem = (
      props: {
        attributes?: DraggableAttributes;
        listeners?: DraggableSyntheticListeners;
        containerRef?: (node: HTMLElement | null) => void;
        style?: React.CSSProperties;
        isDragging?: boolean;
      } = {},
    ) => {
      const commonProps = {
        item,
        isOpen,
        isReorderMode,
        ...props,
      };

      switch (item.type) {
        case 'father':
          return <FatherAccordion key={item.id} {...commonProps} forceOpenChildren={isValueFilterActive} />;
        case 'list':
          return <ItemListTable key={item.id} {...commonProps} />;
        case 'text':
          return <ItemTextTable key={item.id} {...commonProps} />;
        case 'picker':
          return <ItemPickerTable key={item.id} {...commonProps} />;
        case 'input':
        default:
          return <ItemInputTable key={item.id} {...commonProps} />;
      }
    };

    if (isReorderMode) {
      return (
        <SortableItemWrapper key={item.id} id={item.id}>
          {(p) => renderItem(p)}
        </SortableItemWrapper>
      );
    }

    return renderItem();
  });

  if (isReorderMode) {
    return (
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {content}
      </SortableContext>
    );
  }

  return content;
}
