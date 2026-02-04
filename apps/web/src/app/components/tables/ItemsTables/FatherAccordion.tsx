import React from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { ItemRowRecursive } from '@fe/app/components/tables/ItemsTables/ItemRowRecursive';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { BaseItemAccordion } from './BaseItemAccordion';

type Props = {
  item: ItemTreeNodeDto;
  level?: number;
  isOpen?: boolean;
  isReorderMode?: boolean;
  forceOpenChildren?: boolean;
  dragHandleProps?: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
  containerRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
};

export function FatherAccordion(props: Props) {
  const { level = 0, forceOpenChildren = false } = props;

  return (
    <BaseItemAccordion {...props} itemTypeName="father">
      <div className="space-y-6 py-5">
        {props.item.children?.map((child, index) => (
          <React.Fragment key={child.id}>
            <ItemRowRecursive
              item={child}
              level={level + 1}
              isLast={index + 1 === (props.item.children?.length ?? 0)}
              isOpen={forceOpenChildren}
              forceOpenChildren={forceOpenChildren}
            />
          </React.Fragment>
        ))}
      </div>
    </BaseItemAccordion>
  );
}
