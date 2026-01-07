import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';
import { useTranslation } from 'react-i18next';

interface ItemPickerTableProps {
  item: ItemTreeNodeDto
}

export function ItemPickerTable ({ item }: ItemPickerTableProps) {
  const { t } = useTranslation();
  const values = item.values;
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3">
      <h2 className={'bg-brand-300 border-b px-5 py-3 font-semibold'}>
        {item.label} - <span className={'font-medium'}>{t('items:types.picker')}</span>{' '}
      </h2>
      <div className="max-w-full overflow-x-auto">
        <Table>
          {/* Table Header */}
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

          {/* Table Body */}
          <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
            {values &&
              values.length > 0 &&
              values.map((value: ValueDefDto) => (
                <TableRow key={`${item.id}-${value.id}`} className={'even:bg-gray-100'}>
                  <TableCell className="text-theme-sm even:bg- px-5 py-3 text-start text-gray-500 dark:text-gray-400">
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
  );
}
