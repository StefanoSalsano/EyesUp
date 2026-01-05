import { ItemTreeNodeDto } from '@eyesup/contracts';
import { useState } from 'react';
import classNames from 'classnames';
import { ChevronDownIcon } from '@fe/app/icons';

interface ListRowProps {
  item: ItemTreeNodeDto;
}

export function TableRowList({ item }: ListRowProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="w-full">
      <input id="expandCollapse" checked={open} type="checkbox" className="peer sr-only" />
      <label
        htmlFor="expandCollapse"
        className={classNames(
          'flex w-full items-center justify-center bg-blue-100',
          'hover:bg-blue-500',
          'transition-colors duration-1000 ease-in-out',
        )}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Less information' : 'More information'}

        <ChevronDownIcon
          className={classNames('ml-4 transition-transform duration-300 ease-in-out', {
            'rotate-180': open,
            'rotate-0': !open,
          })}
        />
      </label>
      <div
        className={classNames(
          'h-0 overflow-hidden bg-slate-300',
          'peer-checked:h-[200px] peer-checked:overflow-scroll',
          'transition-[height] duration-1000 ease-in-out',
        )}
      >
        <p className="text-black">Lorem ipsum dolor sit amet, consectetur adipiscing elit. [...]</p>
      </div>
    </div>
  );
}
