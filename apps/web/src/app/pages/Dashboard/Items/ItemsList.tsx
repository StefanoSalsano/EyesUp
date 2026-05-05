import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import { useTranslation } from 'react-i18next';
import { ItemTreeNodeDto } from '@eyesup/contracts';
import { useItemTree } from '@fe/app/hooks/useItemTree';
import { useMe } from '@fe/app/hooks/useMe';
import Button from '@fe/app/components/ui/button/Button';
import { Dropdown } from '@fe/app/components/ui/dropdown/Dropdown';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { BoxIcon, DocsIcon, ListIcon, PaperPlaneIcon, TableIcon } from '@fe/app/icons';
import { ROUTES } from '@fe/app/router/routes';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import ItemsTables from '@fe/app/components/tables/ItemsTables/ItemsTables';
import { arrayMove } from '@dnd-kit/sortable';
import { closestCenter, DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { reorderItemsApi } from '@fe/app/api/items.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import Input from '@fe/app/components/form/input/InputField';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
export function ItemsList() {
  const { data: user } = useMe();
  const templateVersionId = user?.build?.templateVersionId ?? 1;

  const [isOpen, setIsOpen] = useState(false);
  const [isReorderMode, setIsReorderMode] = useState(false);
  // Optimistic UI state
  const [localItems, setLocalItems] = useState<ItemTreeNodeDto[]>([]);

  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [itemFilter, setItemFilter] = useState(searchParams.get('item') || '');
  const [valueFilter, setValueFilter] = useState(searchParams.get('value') || '');
  const [debouncedItem, setDebouncedItem] = useState(itemFilter);
  const [debouncedValue, setDebouncedValue] = useState(valueFilter);

  const updateSearchParams = useCallback(
    (key: string, value: string | boolean | undefined) => {
      setSearchParams(
        (prev) => {
          if (value === undefined || value === '' || value === false) {
            prev.delete(key);
          } else {
            prev.set(key, String(value));
          }
          return prev;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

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
      updateSearchParams('item', itemFilter);
      updateSearchParams('value', valueFilter);
    }, 400);
    return () => clearTimeout(t);
  }, [effectiveFilters, itemFilter, valueFilter, updateSearchParams]);

  const { data, error, isFetching, refetch } = useItemTree(templateVersionId, {
    itemLabel: debouncedItem,
    valueLabel: debouncedValue,
  });

  // Sync local items with data when not in reorder mode
  useEffect(() => {
    if (!isReorderMode && data?.items) {
      setLocalItems(data.items);
    }
  }, [data, isReorderMode]);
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
      
      // Ottimistico: aggiorniamo la cache localmente in modo da non dover aspettare il refetch
      queryClient.setQueryData(
        ['itemDefsTree', templateVersionId, 'ACTIVE', debouncedItem, debouncedValue],
        (oldData: any) => {
          if (!oldData) return oldData;
          return {
            ...oldData,
            items: localItems,
          };
        }
      );

      await reorderItemsApi(ids);
      notifyHelper.success(t('items:reorder.title'), t('items:reorder.success'));
      setIsReorderMode(false);
      // Invalidate query to ensure fresh data
      await queryClient.invalidateQueries({ queryKey: ['itemDefsTree'] });
    } catch (e: any) {
      console.error(e);
      let msg = t('items:reorder.error');
      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        msg = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }
      notifyHelper.error(t('error'), msg);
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
        {/* Header Standardized */}
        <div className="shadow-theme-xs mb-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 xl:flex-row dark:border-gray-800 dark:bg-white/3">
          <div className="flex w-full flex-col gap-3 sm:flex-row xl:max-w-3xl">
            {/* Filter Item */}
            <div className="relative w-full">
              <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-gray-400">
                {(isFetching && (debouncedItem || debouncedValue)) ||
                (itemFilter.trim().length >= 3 && itemFilter !== debouncedItem) ||
                (valueFilter.trim().length >= 3 && valueFilter !== debouncedValue) ? (
                  <SpinnerOne size={18} />
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                )}
              </div>
              <Input
                placeholder={t('items:page.filters.itemLabel')}
                value={itemFilter}
                onChange={(e) => setItemFilter(e.target.value)}
                className="border-gray-100 bg-gray-50 pl-11 focus:bg-white dark:border-gray-800 dark:bg-gray-800/50 dark:focus:bg-gray-800"
              />
              {itemFilter && (
                <button
                  onClick={() => setItemFilter('')}
                  className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              )}
              {itemFilter.length > 0 && itemFilter.length < 3 && (
                <div className="animate-in fade-in slide-in-from-top-1 absolute top-full left-0 z-20 mt-1 flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-600 shadow-sm dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-500">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  {t('common:search.minChars', 'Inserisci almeno 3 caratteri')}
                </div>
              )}
            </div>

            {/* Filter Value */}
            <div className="relative w-full">
              <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-gray-400">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <Input
                placeholder={t('items:page.filters.valueLabel')}
                value={valueFilter}
                onChange={(e) => setValueFilter(e.target.value)}
                className="border-gray-100 bg-gray-50 pl-11 focus:bg-white dark:border-gray-800 dark:bg-gray-800/50 dark:focus:bg-gray-800"
              />
              {valueFilter && (
                <button
                  onClick={() => setValueFilter('')}
                  className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>
              )}
              {valueFilter.length > 0 && valueFilter.length < 3 && (
                <div className="animate-in fade-in slide-in-from-top-1 absolute top-full left-0 z-20 mt-1 flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-600 shadow-sm dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-500">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                    <line x1="12" y1="9" x2="12" y2="13"></line>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                  {t('common:search.minChars', 'Inserisci almeno 3 caratteri')}
                </div>
              )}
            </div>
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-4 xl:w-auto">
            <div className="hidden border-r border-gray-100 pr-4 text-right lg:block dark:border-gray-800">
              <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                {t('items:page.total_count')}
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{data?.items?.length ?? 0}</p>
            </div>

            {isReorderMode ? (
              <div className="flex w-full items-center gap-3 sm:w-auto">
                <Button variant="outline" className="flex-1 sm:flex-none" onClick={handleCancelReorder}>
                  {t('cancel')}
                </Button>
                <Button variant="primary" className="flex-1 sm:flex-none" onClick={handleSaveOrder}>
                  {t('save')}
                </Button>
              </div>
            ) : (
              <div className="flex w-full items-center gap-3 sm:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsReorderMode(true)}
                  className="h-11 flex-1 border-gray-200 px-4 text-gray-700 sm:flex-none dark:border-gray-800 dark:text-gray-400"
                  disabled={!!itemFilter || !!valueFilter}
                >
                  <span className="flex items-center gap-2">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                      <line x1="6" y1="19" x2="18" y2="19"></line>
                    </svg>
                    {t('items:page.reorderList')}
                  </span>
                </Button>

                <div className="relative flex-1 sm:flex-none">
                  <Button
                    variant="primary"
                    onClick={toggleDropdown}
                    className="flex h-11 w-full items-center justify-center gap-2 px-6 sm:w-auto"
                  >
                    <span className="font-bold">{t('items:page.addCta')}</span>
                    <svg
                      className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                  </Button>

                  <Dropdown
                    isOpen={isOpen}
                    onClose={closeDropdown}
                    className="shadow-theme-lg dark:bg-gray-dark absolute right-0 z-50 mt-2 flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800"
                  >
                    <ul>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                        onClick={() => onItemClick('list')}
                      >
                        <ListIcon className={'text-2xl'} />
                        {t('items:types.list')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                        onClick={() => onItemClick('text')}
                      >
                        <DocsIcon className={'text-2xl'} />
                        {t('items:types.text')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                        onClick={() => onItemClick('input')}
                      >
                        <PaperPlaneIcon className={'text-2xl'} />
                        {t('items:types.input')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
                        onClick={() => onItemClick('picker')}
                      >
                        <TableIcon className={'text-2xl'} />
                        {t('items:types.picker')}
                      </li>
                      <li
                        className="group text-theme-sm flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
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

        <div className="min-h-[400px] space-y-6">
          {isFetching && !data?.items?.length ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/3">
              <SkeletonList />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-20 text-center dark:border-gray-800 dark:bg-white/3">
              <div className="inline-flex flex-col items-center">
                <div className="mb-4 rounded-full bg-red-50 p-4 dark:bg-red-500/10">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-red-500"
                  >
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                </div>
                <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('error')}</h4>
                <p className="mb-6 max-w-md text-sm text-gray-500 dark:text-gray-400">
                  {String((error as { message?: string })?.message ?? t('items:page.errorLoading'))}
                </p>
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                  {t('retry')}
                </Button>
              </div>
            </div>
          ) : !data?.items?.length ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-20 text-center text-sm text-gray-500 italic dark:border-gray-800 dark:bg-white/3">
              <div className="mb-4 opacity-20">
                <svg
                  className="mx-auto"
                  width="64"
                  height="64"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                  <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
              </div>
              {t('items:page.empty')}
            </div>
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
      </div>
    </>
  );
}
