import { ItemTreeNodeDto } from '@eyesup/contracts';
import { TableCell, TableRow } from '@fe/app/components/ui/table';
import Badge from '@fe/app/components/ui/badge/Badge';

interface TableRowFatherProps {
  item: ItemTreeNodeDto;
}

export function TableRowFather({item}: TableRowFatherProps) {
  console.log(item);
  return (
    <TableRow>
      <TableCell className="px-5 py-4 text-start sm:px-6">
        <span className="text-theme-sm block font-medium text-gray-800 dark:text-white/90">{item.label}</span>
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
          color={item.status === 'ACTIVE' ? 'success' : item.status === 'ARCHIVED' ? 'warning' : 'error'}
        >
          {item.status}
        </Badge>
      </TableCell>
      <TableCell className="text-theme-sm px-5 py-3 text-gray-500 dark:text-gray-400">...</TableCell>
    </TableRow>
  );
}
