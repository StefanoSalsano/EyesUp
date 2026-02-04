import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';

interface SortableItemProps {
    id: number;
    children: (props: {
        containerRef: (node: (HTMLElement | null)) => void;
        style: {
            transform: string | undefined;
            transition: string | undefined;
            opacity: number;
            zIndex: number | undefined;
            position: React.CSSProperties['position']
        };
        dragHandleProps: {
            attributes: DraggableAttributes;
            listeners: DraggableSyntheticListeners;
        };
        isDragging: boolean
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
                dragHandleProps: { attributes, listeners: listeners as DraggableSyntheticListeners },
                isDragging,
            })}
        </>
    );
}
