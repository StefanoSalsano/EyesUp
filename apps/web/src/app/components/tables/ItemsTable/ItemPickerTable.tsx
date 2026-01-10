import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';
import { useTranslation } from 'react-i18next';
import { useEffect, useId, useState } from 'react';
import { ChevronDownIcon } from '@fe/app/icons';
import classNames from 'classnames';

interface ItemPickerTableProps {
  item: ItemTreeNodeDto;
  isChild?: boolean;
  isOpen?: boolean;
}

export function ItemPickerTable({ item, isChild = false, isOpen = false }: ItemPickerTableProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(isOpen);
  const uid = useId();

  useEffect(() => {
    setOpen(isOpen);
  }, [isOpen]);

  const values = item.values;

  const panelId = `panel-${uid}`;
  const buttonId = `button-${uid}`;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className={`flex w-full items-center justify-between px-5 py-3 text-left font-semibold ${isChild ? 'bg-amber-200' : 'bg-brand-200'}`}
        onClick={() => setOpen((v) => !v)}
      >
        <span>
          {item.label} - <span className="font-medium">{t('items:types.picker')}</span>{' '}
        </span>

        <ChevronDownIcon
          className={classNames('ml-4 transition-transform duration-300 ease-in-out', {
            'rotate-180': open,
            'rotate-0': !open,
          })}
        />
      </button>

      <div
        id={panelId}
        className={classNames(
          'grid overflow-hidden transition-[grid-template-rows] duration-700 ease-in-out',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="min-h-0 max-w-full overflow-x-auto overflow-y-hidden">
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
                <TableRow key={`${item.id}-${value.id}`} className="even:bg-gray-100">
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
        </div>
      </div>
    </div>
  );
}
