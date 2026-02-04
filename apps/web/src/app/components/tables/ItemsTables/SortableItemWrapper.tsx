import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';

interface SortableItemProps {
    id: number;
    children: (props: {
        setNodeRef: (node: HTMLElement | null) => void;
        style: React.CSSProperties;
        dragHandleProps: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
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
                // @ts-expect-error dnd-kit Ref type mismatch
                containerRef: setNodeRef,
                style,
                dragHandleProps: { ...attributes, ...listeners },
                isDragging,
            })}
        </>
    );
}
