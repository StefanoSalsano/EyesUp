import { Table, TableBody, TableCell, TableHeader, TableRow } from '../../ui/table';

import Badge from '../../ui/badge/Badge';
import { useTranslation } from 'react-i18next';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { TableRowFather } from '@fe/app/components/tables/ItemsTable/TableRowFather';

interface ItemTableProps {
  items: ItemTreeNodeDto[];
}

export default function ItemsTable({ items }: ItemTableProps) {
  const { t } = useTranslation();
  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3">
      <div className="max-w-full overflow-x-auto">
        <Table>
          {/* Table Header */}
          <TableHeader className="border-b border-gray-100 dark:border-white/5">
            <TableRow>
              <TableCell
                isHeader
                className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
              >
                {t('items:page.tableHeaders.label')}
              </TableCell>
              <TableCell
                isHeader
                className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
              >
                {t('items:page.tableHeaders.type')}
              </TableCell>
              <TableCell
                isHeader
                className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
              >
                {t('items:page.tableHeaders.eyeScope')}
              </TableCell>
              <TableCell
                isHeader
                className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
              >
                {t('items:page.tableHeaders.status')}
              </TableCell>
              <TableCell
                isHeader
                className="text-theme-xs px-5 py-3 text-start font-medium text-gray-500 dark:text-gray-400"
              >
                {t('actions')}
              </TableCell>
            </TableRow>
          </TableHeader>

          {/* Table Body */}
          <TableBody className="divide-y divide-gray-100 dark:divide-white/5">
            {items.map((item: ItemTreeNodeDto) => {
              if (item.type === 'father') {
                return (
                  <TableRowFather key={item.id} item={item} />
                );
              } else {
                return (
                  <TableRow key={item.id}>
                    <TableCell className="px-5 py-4 text-start sm:px-6">
                      <span className="text-theme-sm block font-medium text-gray-800 dark:text-white/90">
                        {item.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      {item.type}
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      {item.eyeScope}
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-start text-gray-500 dark:text-gray-400">
                      <Badge
                        size="sm"
                        color={
                          item.status === 'ACTIVE'
                            ? 'success'
                            : item.status === 'ARCHIVED'
                              ? 'warning'
                              : 'error'
                        }
                      >
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">
                      ...
                    </TableCell>
                  </TableRow>
                );
              }
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
