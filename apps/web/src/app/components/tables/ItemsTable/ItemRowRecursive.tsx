import React from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { TableRowFather } from './TableRowFather';
import { TableRowChild } from '@fe/app/components/tables/ItemsTable/TableRowChild';

type Props = {
  node: ItemTreeNodeDto;
  level?: number; // utile per indentazione
  isLast?: boolean;
};

export function ItemRowRecursive({ node, level = 0, isLast = true }: Props) {
  const isFather = node.type === 'father';
  return (
    <>
      {/* 1) RIGA DEL NODO */}
      {isFather ? (
        <TableRowFather item={node} level={level} />
      ) : (
        // Se vuoi, crea TableRowChild e passagli level
        <TableRowChild item={node} level={level} isLast={isLast} />
      )}

      {/* 2) FIGLI (RICORSIONE) */}
      {node.children?.length > 0 &&
        node.children.map((child: ItemTreeNodeDto, index: number) => (
          <React.Fragment key={child.id}>
            <ItemRowRecursive node={child} level={level + 1} isLast={index + 1 === node.children.length} />
          </React.Fragment>
        ))}
    </>
  );
}
