import React from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { TableRowChild } from '@fe/app/components/tables/ItemsTable/TableRowChild';
import { useTranslation } from 'react-i18next';

type Props = {
  item: ItemTreeNodeDto;
  level?: number; // utile per indentazione
  isLast?: boolean;
};

export function ItemRowRecursive({ item, level = 0, isLast = true }: Props) {
  const { t } = useTranslation();
  const isFather = item.type === 'father';
  return (
    <>
      {/* 1) RIGA DEL NODO */}
      {isFather ? (
        <h2 className={'bg-brand-300 border-b px-5 py-3 font-semibold'}>
          {item.label} - <span className={'font-medium'}>{t('items:types.father')}</span>{' '}
        </h2>
      ) : (
        <TableRowChild item={item} level={level} isLast={isLast} />
      )}

      {/* 2) FIGLI (RICORSIONE) */}
      {item.children?.length > 0 &&
        item.children.map((child: ItemTreeNodeDto, index: number) => (
          <React.Fragment key={child.id}>
            <ItemRowRecursive item={child} level={level + 1} isLast={index + 1 === item.children.length} />
          </React.Fragment>
        ))}
    </>
  );
}
