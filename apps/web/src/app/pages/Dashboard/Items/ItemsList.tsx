import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { useItemTree } from '@fe/app/hooks/useItemTree';
import Button from '@fe/app/components/ui/button/Button';
import { Dropdown } from '@fe/app/components/ui/dropdown/Dropdown';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BoxIcon, DocsIcon, ListIcon, PaperPlaneIcon, TableIcon } from '@fe/app/icons';
import { ROUTES } from '@fe/app/router/routes';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import ItemsTables from '@fe/app/components/tables/ItemsTables/ItemsTables';
import { arrayMove } from '@dnd-kit/sortable';
import { closestCenter, DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { reorderItemsApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';

export function ItemsList() {
  const [isOpen, setIsOpen] = useState(false);
  const [isReorderMode, setIsReorderMode] = useState(false);
  // Optimistic UI state
  const [localItems, setLocalItems] = useState<ItemTreeNodeDto[]>([]);

  const [itemFilter, setItemFilter] = useState('');
  const [valueFilter, setValueFilter] = useState('');
  const [debouncedItem, setDebouncedItem] = useState('');
  const [debouncedValue, setDebouncedValue] = useState('');

  // ✅ filtro attivo solo dalla 3a lettera
  const effectiveFilters = useMemo(() => {
    const i = itemFilter.trim();
    const v = valueFilter.trim();
    return {
      itemLabel: i.length >= 3 ? i : '',
      valueLabel: v.length >= 3 ? v : '',
    };
  }, [itemFilter, valueFilter]);

  // ✅ debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedItem(effectiveFilters.itemLabel);
      setDebouncedValue(effectiveFilters.valueLabel);
    }, 400);
    return () => clearTimeout(t);
  }, [effectiveFilters]);

  const { data, error, isFetching, refetch } = useItemTree(1, {
    itemLabel: debouncedItem,
    valueLabel: debouncedValue,
  });

  // Sync local items with data when not in reorder mode
  useEffect(() => {
    if (!isReorderMode && data?.items) {
      setLocalItems(data.items);
    }
  }, [data, isReorderMode]);

  const navigate = useNavigate();
  const { t } = useTranslation();

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }
  function closeDropdown() {
    setIsOpen(false);
  }

  const onItemClick = (type: string) => {
    navigate(`${ROUTES.ITEMS}/create/${type}`);
  };


  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setLocalItems((items) => {
        const oldIndex = items.findIndex((i) => i.id === active.id);
        const newIndex = items.findIndex((i) => i.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  }

  const handleSaveOrder = async () => {
    try {
      const ids = localItems.map((i) => i.id);
      await reorderItemsApi(ids);
      notifyHelper.success(t('items:reorder.title'), t('items:reorder.success'));
      setIsReorderMode(false);
      // Invalidate query to ensure fresh data
      await queryClient.invalidateQueries({ queryKey: ['itemDefsTree'] });
    } catch (e) {
      console.error(e);
      notifyHelper.error(t('error'), t('items:reorder.error'));
    }
  };

  const handleCancelReorder = () => {
    setIsReorderMode(false);
    if (data?.items) {
      setLocalItems(data.items);
    }
  };

  // ✅ openTables cambia solo quando arrivano i NUOVI dati (no toggle sui placeholder)
  const openTablesRef = useRef(false);
  const wantOpenTables = debouncedItem.trim().length > 2 || debouncedValue.trim().length > 2;
  if (!isFetching) {
    openTablesRef.current = wantOpenTables;
  }
  const openTables = openTablesRef.current;

  return (
    <>
      <PageMeta title="EyesUP" description={t('items:page.list')} />
      <PageBreadcrumb pageTitle={t('items:page.label')} />

      <div className="space-y-6">
        <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row lg:block">
            <div className="flex flex-wrap gap-3">
              {/* --- Filtro Item --- */}
              <div className="relative bg-white">
                <button className="absolute top-1/2 left-4 -translate-y-1/2" type="button">
                  <svg
                    className="fill-gray-500 dark:fill-gray-400"
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
                    />
                  </svg>
                </button>
                <input
                  type="text"
                  value={itemFilter}
                  onChange={(e) => setItemFilter(e.target.value)}
                  placeholder={t('items:page.filters.itemLabel')}
                  className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent py-2.5 pr-10 pl-12 text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden sm:w-[220px] dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                />
              </div>

              {/* --- Filtro Value --- */}
              <div className="relative bg-white">
                <button className="absolute top-1/2 left-4 -translate-y-1/2" type="button">
                  <svg
                    className="fill-gray-500 dark:fill-gray-400"
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M3.04175 9.37363C3.04175 5.87693 5.87711 3.04199 9.37508 3.04199C12.8731 3.04199 15.7084 5.87693 15.7084 9.37363C15.7084 12.8703 12.8731 15.7053 9.37508 15.7053C5.87711 15.7053 3.04175 12.8703 3.04175 9.37363ZM9.37508 1.54199C5.04902 1.54199 1.54175 5.04817 1.54175 9.37363C1.54175 13.6991 5.04902 17.2053 9.37508 17.2053C11.2674 17.2053 13.003 16.5344 14.357 15.4176L17.177 18.238C17.4699 18.5309 17.9448 18.5309 18.2377 18.238C18.5306 17.9451 18.5306 17.4703 18.2377 17.1774L15.418 14.3573C16.5365 13.0033 17.2084 11.2669 17.2084 9.37363C17.2084 5.04817 13.7011 1.54199 9.37508 1.54199Z"
                    />
                  </svg>
                </button>
                <input
                  type="text"
                  value={valueFilter}
                  onChange={(e) => setValueFilter(e.target.value)}
                  placeholder={t('items:page.filters.valueLabel')}
                  className="dark:bg-dark-900 shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/10 dark:focus:border-brand-800 h-11 w-full rounded-lg border border-gray-200 bg-transparent py-2.5 pr-10 pl-12 text-sm text-gray-800 placeholder:text-gray-400 focus:ring-3 focus:outline-hidden sm:w-[220px] dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30"
                />
              </div>

              {/* ✅ feedback */}
              {(isFetching || itemFilter !== debouncedItem || valueFilter !== debouncedValue) && (
                <div className="flex items-center text-xs text-gray-400">
                  <SpinnerOne size={20} />
                </div>
              )}
            </div>
          </div>

          <div className="relative">
            {isReorderMode ? (
              <div className="flex items-center gap-3">
                <Button variant="outline" onClick={handleCancelReorder}>
                  {t('cancel')}
                </Button>
                <Button variant="primary" onClick={handleSaveOrder}>
                  {t('save')}
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsReorderMode(true)}
                  className="flex items-center text-gray-700 dark:text-gray-400"
                  // Disabilita se ci sono filtri attivi (opzionale, ma consigliato per evitare confusione)
                  disabled={!!itemFilter || !!valueFilter}
                  title={t('items:reorder.enable')}
                >
                  <ListIcon className="h-5 w-5" />
                </Button>

                <div className="relative">
                  <Button
                    variant={'primary'}
                    onClick={toggleDropdown}
                    className="dropdown-toggle flex items-center text-gray-700 dark:text-gray-400"
                  >
                    <span className="text-theme-sm mr-1 block font-medium">{t('items:page.addCta')}</span>
                    <svg
                      className={`stroke-gray-500 transition-transform duration-200 dark:stroke-gray-400 ${isOpen ? 'rotate-180' : ''
                        }`}
                      width="18"
                      height="20"
                      viewBox="0 0 18 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Button>

                  <Dropdown
                    isOpen={isOpen}
                    onClose={closeDropdown}
                    className="shadow-theme-lg dark:bg-gray-dark absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800"
                  >
                    <ul>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                        onClick={() => onItemClick('list')}
                      >
                        <ListIcon className={'text-2xl'} />
                        {t('items:types.list')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                        onClick={() => onItemClick('text')}
                      >
                        <DocsIcon className={'text-2xl'} />
                        {t('items:types.text')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                        onClick={() => onItemClick('input')}
                      >
                        <PaperPlaneIcon className={'text-2xl'} />
                        {t('items:types.input')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                        onClick={() => onItemClick('picker')}
                      >
                        <TableIcon className={'text-2xl'} />
                        {t('items:types.picker')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
                        onClick={() => onItemClick('father')}
                      >
                        <BoxIcon className={'text-2xl'} />
                        {t('items:types.father')}
                      </li>
                    </ul>
                  </Dropdown>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ✅ SOLO area risultati cambia */}
        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4">
            <p className="font-medium text-red-700">{t('error')}</p>
            <p className="mt-1 text-sm text-red-700/80">{String(error.message ?? t('error'))}</p>
            <button
              onClick={() => refetch()}
              className="mt-3 inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-red-100"
            >
              {t('retry')}
            </button>
          </div>
        ) : !data?.items?.length ? (
          <p className="font-medium">{t('items:page.empty')}</p>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <ItemsTables
              key={openTables ? 'open' : 'closed'} // ✅ quando cambia modalità, gli accordion nascono già corretti
              items={isReorderMode ? localItems : data.items}
              openTables={openTables}
              isValueFilterActive={debouncedValue.trim().length > 2}
              isReorderMode={isReorderMode}
            />
          </DndContext>
        )}
      </div>
    </>
  );
}
