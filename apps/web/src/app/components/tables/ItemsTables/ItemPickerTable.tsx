import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';
import { useTranslation } from 'react-i18next';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { BaseItemAccordion } from './BaseItemAccordion';

interface ItemPickerTableProps {
  item: ItemTreeNodeDto;
  isChild?: boolean;
  isOpen?: boolean;
  isReorderMode?: boolean;
  dragHandleProps?: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
  containerRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
}

export function ItemPickerTable(props: ItemPickerTableProps) {
  const { t } = useTranslation();
  const values = props.item.values;

  return (
    <BaseItemAccordion {...props} itemTypeName="picker">
      <Table>
        <TableHeader className="border-b border-gray-100 dark:border-white/5">
          <TableRow>
            <TableCell
              isHeader
              className="text-theme-xs w-1/3 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.label')}
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/6 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.type')}
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/6 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.min')}
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/6 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.max')}
            </TableCell>
            <TableCell
              isHeader
              className="text-theme-xs w-1/6 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
            >
              {t('items:page.tableHeaders.interval')}
            </TableCell>
          </TableRow>
        </TableHeader>

        <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
          {values?.map((value: ValueDefDto) => (
            <TableRow key={`${props.item.id}-${value.id}`} className="even:bg-gray-100">
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.label}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.type}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.min ?? '-'}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.max ?? '-'}
              </TableCell>
              <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                {value.interval ?? '-'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </BaseItemAccordion>
  );
}
