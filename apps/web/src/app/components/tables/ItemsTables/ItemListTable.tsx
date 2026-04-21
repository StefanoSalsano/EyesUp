import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';
import { useTranslation } from 'react-i18next';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { BaseItemAccordion } from './BaseItemAccordion';

interface ItemListTableProps {
  item: ItemTreeNodeDto;
  isChild?: boolean;
  isOpen?: boolean;
  isReorderMode?: boolean;
  attributes?: DraggableAttributes;
  listeners?: DraggableSyntheticListeners;
  containerRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
}

export function ItemListTable(props: ItemListTableProps) {
  const { t } = useTranslation();
  const values = props.item.values;

  return (
    <BaseItemAccordion {...props} itemTypeName="list">
      <Table>
        <TableHeader className="border-b border-gray-100 dark:border-white/5">
          <TableRow>
            <TableCell
              isHeader
              className="text-theme-xs w-1/2 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.label')}
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/4 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              ICD-10
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/4 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.type')}
            </TableCell>
          </TableRow>
        </TableHeader>

        <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
          {values?.map((value: ValueDefDto) => (
            <TableRow key={`${props.item.id}-${value.id}`} className="even:bg-gray-100">
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.label}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400 font-mono">
                {value.icd10 || '-'}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.type}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </BaseItemAccordion>
  );
}
