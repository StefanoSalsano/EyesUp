import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';
import { useTranslation } from 'react-i18next';
import { useEffect, useId, useState } from 'react';
import { ChevronDownIcon, PencilIcon, TrashBinIcon } from '@fe/app/icons';
import classNames from 'classnames';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@fe/app/router/routes';

interface ItemListTableProps {
  item: ItemTreeNodeDto;
  isChild?: boolean;
  isOpen?: boolean;
}

export function ItemListTable({ item, isChild = false, isOpen = false }: ItemListTableProps) {
  const [open, setOpen] = useState(isOpen);
  const { t } = useTranslation();
  const uid = useId();
  const values = item.values;
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(isOpen);
  }, [isOpen]);

  const panelId = `panel-${uid}`;
  const buttonId = `button-${uid}`;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3`}
    >
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className={`flex w-full items-center justify-between px-5 py-3 text-left ${isChild ? 'bg-amber-200' : 'bg-brand-200'}`}
        onClick={() => setOpen((v) => !v)}
      >
        <div className="flex items-center space-x-3">
          <ChevronDownIcon
            className={classNames('transition-transform duration-300 ease-in-out', {
              'rotate-360': open,
              'rotate-270': !open,
            })}
          />
          <h2 className="font-semibold">
            {item.label} - <span className="font-medium">{t('items:types.list')}</span>
          </h2>
        </div>

        <div className="flex items-center space-x-4" onClick={(e) => e.stopPropagation()}>
          <PencilIcon
            className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
            onClick={() => {
              navigate(`${ROUTES.ITEMS}/edit/list/${item.id}`);
            }}
          />

          <TrashBinIcon
            className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
            onClick={() => {
              // delete
            }}
          />
        </div>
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
                  className="text-theme-xs w-2/3 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  {t('items:page.tableHeaders.label')}
                </TableCell>
                <TableCell
                  isHeader
                  className="text-theme-xs w-1/3 px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
                >
                  {t('items:page.tableHeaders.type')}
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
