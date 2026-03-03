import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';

interface SortableItemProps {
  id: number;
  children: (props: {
    containerRef: (node: HTMLElement | null) => void;
    style: React.CSSProperties;
    attributes: DraggableAttributes;
    listeners: DraggableSyntheticListeners | undefined;
    isDragging: boolean;
  }) => React.ReactNode;
}

export function SortableItemWrapper({ id, children }: SortableItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : undefined,
    position: 'relative' as const,
  };

  return (
    <>
      {children({
        containerRef: setNodeRef,
        style,
        attributes,
        listeners,
        isDragging,
      })}
    </>
  );
}
