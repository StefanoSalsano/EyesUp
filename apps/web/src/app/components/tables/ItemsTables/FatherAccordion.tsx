import React, { useEffect, useId, useState } from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { ChevronDownIcon } from '@fe/app/icons';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { ItemRowRecursive } from '@fe/app/components/tables/ItemsTables/ItemRowRecursive';

type Props = {
  item: ItemTreeNodeDto;
  level?: number;
  isOpen?: boolean;
};

export function FatherAccordion({ item, level = 0, isOpen = false }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(isOpen);
  const uid = useId();

  useEffect(() => {
    setOpen(isOpen);
  }, [isOpen]);

  const panelId = `panel-${uid}`;
  const buttonId = `button-${uid}`;

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3">
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        className="bg-brand-200 flex w-full items-center justify-between px-5 py-3 text-left font-semibold"
        onClick={() => setOpen((v) => !v)}
      >
        <span>
          {item.label} - <span className="font-medium">{t('items:types.father')}</span>{' '}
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
          <div className="space-y-6 py-5">
            {item.children?.map((child, index) => (
              <React.Fragment key={child.id}>
                <ItemRowRecursive
                  item={child}
                  level={level + 1}
                  isLast={index + 1 === (item.children?.length ?? 0)}
                />
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
