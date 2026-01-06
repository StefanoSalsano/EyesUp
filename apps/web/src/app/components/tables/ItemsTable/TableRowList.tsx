import { ItemTreeNodeDto, ValueDefDto } from '@eyesup/contracts';
import { useId, useState } from 'react';
import classNames from 'classnames';
import { ChevronDownIcon } from '@fe/app/icons';
import { Table, TableBody, TableCell, TableRow } from '@fe/app/components/ui/table';

interface ListRowProps {
  item: ItemTreeNodeDto;
  paddingLeft?: number;
  border?: boolean;
}

export function TableRowList({ item, paddingLeft, border = true }: ListRowProps) {
  const [open, setOpen] = useState(false);
  const uid = useId(); // unico per istanza
  const inputId = `expandCollapse-${uid}`;

  return (
    <TableRow className={`w-full ${border ? '' : 'border-none'}`}>
      <TableCell className="flex flex-col px-5 py-4 text-start sm:px-6">
        <input
          id="expandCollapse"
          checked={open}
          onChange={() => {
            /* empty */
          }}
          type="checkbox"
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className={classNames(
            `text-theme-sm flex w-full cursor-pointer items-center justify-start font-medium text-gray-800 dark:text-white/90`,
            'transition-colors duration-1000 ease-in-out',
          )}
          onClick={() => setOpen(!open)}
          style={{ paddingLeft: paddingLeft }}
        >
          {item.label}
          <ChevronDownIcon
            className={classNames('ml-4 transition-transform duration-300 ease-in-out', {
              'rotate-180': open,
              'rotate-0': !open,
            })}
          />
        </label>
        <div
          className={classNames(
            'grid grid-rows-[0fr] overflow-hidden',
            'peer-checked:grid-rows-[1fr]',
            'transition-[grid-template-rows] duration-1000 ease-in-out',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <Table>
              <TableBody>
                {item.values.map((value: ValueDefDto) => (
                  <TableRow className="list-inside list-disc">
                    <TableCell className="px-4 py-2 text-start sm:px-4">
                      <ul
                        className="text-theme-sm list-inside list-disc font-medium text-gray-800 dark:text-white/90"
                        style={{ paddingLeft: paddingLeft ? paddingLeft + 4 : 4 }}
                      >
                        <li>{value.label}</li>
                      </ul>
                    </TableCell>
                    <TableCell className="px-4 py-2 text-start sm:px-4">{value.type}</TableCell>
                    <TableCell className="px-4 py-2 text-start sm:px-4">...</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      </TableCell>
    </TableRow>
  );
}
