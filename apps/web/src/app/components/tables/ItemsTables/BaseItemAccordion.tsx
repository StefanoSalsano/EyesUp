import { ReactNode } from 'react';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { Trans, useTranslation } from 'react-i18next';
import { ChevronDownIcon, MenuIcon, PencilIcon, TrashBinIcon } from '@fe/app/icons';
import classNames from 'classnames';
import { DraggableAttributes, DraggableSyntheticListeners } from '@dnd-kit/core';
import { useItemActions } from '@fe/app/hooks/useItemActions';
import Button from '@fe/app/components/ui/button/Button';
import { Modal } from '@fe/app/components/ui/modal';

interface BaseItemAccordionProps {
    item: ItemTreeNodeDto;
    itemTypeName: string; // e.g. 'input', 'picker', 'text'
    children: ReactNode; // The table content
    isChild?: boolean;
    isOpen?: boolean;
    isReorderMode?: boolean;
    dragHandleProps?: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners };
    containerRef?: (node: HTMLElement | null) => void;
    style?: React.CSSProperties;
}

export function BaseItemAccordion({
    item,
    itemTypeName,
    children,
    isChild = false,
    isOpen = false,
    isReorderMode = false,
    dragHandleProps,
    containerRef,
    style,
}: BaseItemAccordionProps) {
    const { t } = useTranslation();
    const {
        open,
        toggleOpen,
        isModalOpen,
        openModal,
        closeModal,
        handleDelete,
        handleEdit,
    } = useItemActions(item, isOpen);

    const panelId = `panel-${item.id}`;
    const buttonId = `button-${item.id}`;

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
                    className={`flex w-full items-center justify-between px-5 py-3 text-left font-semibold ${isChild ? 'bg-amber-200' : 'bg-brand-200'} ${isReorderMode ? 'cursor-default' : ''}`}
                    onClick={() => !isReorderMode && toggleOpen()}
                >
                    <div className="flex items-center space-x-3">
                        {isReorderMode ? (
                            <div
                                {...dragHandleProps?.attributes}
                                {...dragHandleProps?.listeners}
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
                        <span>
                            {item.label} - <span className="font-medium">{t(`items:types.${itemTypeName}`)}</span>{' '}
                        </span>
                    </div>
                    {!isReorderMode && (
                        <div className="flex items-center space-x-4" onClick={(e) => e.stopPropagation()}>
                            <PencilIcon
                                className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
                                onClick={() => handleEdit(itemTypeName)}
                            />

                            <TrashBinIcon
                                className="cursor-pointer transition-transform duration-200 ease-out hover:scale-150 active:scale-95"
                                onClick={() => openModal()}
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
                        {children}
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
