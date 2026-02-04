import React, { useEffect, useId, useState } from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { ChevronDownIcon, MenuIcon, PencilIcon, TrashBinIcon } from '@fe/app/icons';
import classNames from 'classnames';
import { Trans, useTranslation } from 'react-i18next';
import { ItemRowRecursive } from '@fe/app/components/tables/ItemsTables/ItemRowRecursive';
import { useModal } from '@fe/app/hooks/useModal';
import { useNavigate } from 'react-router-dom';
import { deleteItemApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { ROUTES } from '@fe/app/router/routes';
import Button from '@fe/app/components/ui/button/Button';
import { Modal } from '@fe/app/components/ui/modal';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';

type Props = {
  item: ItemTreeNodeDto;
  level?: number;
  isOpen?: boolean;
  isReorderMode?: boolean;
  forceOpenChildren?: boolean;
  dragHandleProps?: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
  containerRef?: (node: HTMLElement | null) => void;
  style?: React.CSSProperties;
};

export function FatherAccordion({
  item,
  level = 0,
  isOpen = false,
  isReorderMode = false,
  forceOpenChildren = false,
  dragHandleProps,
  containerRef,
  style,
}: Props) {
  const [open, setOpen] = useState(isOpen);
  const { isOpen: isModalOpen, openModal, closeModal } = useModal();

  const { t } = useTranslation();
  const uid = useId();
  const navigate = useNavigate();

  useEffect(() => {
    setOpen(isOpen);
  }, [isOpen]);

  const panelId = `panel-${uid}`;
  const buttonId = `button-${uid}`;

  const handleDelete = async () => {
    try {
      await deleteItemApi(String(item.id));
      notifyHelper.success(t('items:delete.title'), t('items:delete.success'));

      // chiudi modal e pulisci selezionato
      closeModal();

      // 1) invalida cache → nuova chiamata al BE e lista aggiornata
      await queryClient.invalidateQueries({
        queryKey: ['itemDefsTree', item.templateVersionId, 'ACTIVE', ''],
      });
      navigate(ROUTES.ITEMS);
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('error'), t('items:delete.error'));
    }
  };

  return (
    <>
      <div
        ref={containerRef}
        style={style}
        className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/5 dark:bg-white/3"
      >
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          className={`bg-brand-200 flex w-full items-center justify-between px-5 py-3 text-left font-semibold ${isReorderMode ? 'cursor-default' : ''}`}
          onClick={() => !isReorderMode && setOpen((v) => !v)}
        >
          <div className="flex items-center space-x-3">
            {isReorderMode ? (
              <div
                {...dragHandleProps}
                className="hover:text-brand-600 flex cursor-grab items-center justify-center text-gray-700 active:cursor-grabbing"
              >
                <MenuIcon className="h-6 w-6" />
              </div>
            ) : (
              <ChevronDownIcon
                className={classNames('transition-transform duration-300 ease-in-out', {
                  'rotate-360': open,
                  'rotate-270': !open,
                })}
              />
            )}
            <h2 className="font-semibold">
              {item.label} - <span className="font-medium">{t('items:types.father')}</span>{' '}
            </h2>
          </div>

          {!isReorderMode && (
            <div className="flex items-center space-x-4" onClick={(e) => e.stopPropagation()}>
              <PencilIcon
                className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
                onClick={() => {
                  navigate(`${ROUTES.ITEMS}/edit/father/${item.id}`);
                }}
              />

              <TrashBinIcon
                className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
                onClick={() => {
                  openModal();
                }}
              />
            </div>
          )}
        </button>

        <div
          id={panelId}
          className={classNames(
            'grid overflow-hidden transition-[grid-template-rows] duration-700 ease-in-out',
            !isReorderMode && open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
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
                    isOpen={forceOpenChildren}
                    forceOpenChildren={forceOpenChildren}
                  />
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Modal showCloseButton={false} isOpen={isModalOpen} onClose={closeModal} className="m-4 max-w-[500px]">
        <div className="no-scrollbar relative w-full max-w-[500px] overflow-y-auto rounded-3xl bg-white p-4 lg:p-4 dark:bg-gray-900">
          <div className="px-2 text-center">
            <h4 className="mb-2 text-xl font-semibold text-gray-800 dark:text-white/90">
              {t('items:delete.title')}
            </h4>
            <p className="mb-6 text-sm text-gray-500 lg:mb-7 dark:text-gray-400">
              <Trans
                i18nKey="items:delete.areYouSure"
                values={{ label: item.label }}
                components={{ b: <strong /> }}
              />
            </p>
          </div>
          <div className="mt-6 flex items-center justify-center gap-3 px-2">
            <Button size="sm" variant="outline" onClick={closeModal}>
              {t('no')}
            </Button>
            <Button size="sm" onClick={handleDelete}>
              {t('yes')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
