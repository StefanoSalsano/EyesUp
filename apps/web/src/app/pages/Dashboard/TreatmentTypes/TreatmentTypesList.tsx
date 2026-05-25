import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTreatmentTypes } from '@fe/app/hooks/useTreatmentTypes';
import { InfiniteData } from '@tanstack/react-query';
import { TreatmentTypeResponseDto, Pagination } from '@eyesup/contracts';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useModal } from '@fe/app/hooks/useModal';
import { Modal } from '@fe/app/components/ui/modal';
import { deleteTreatmentTypeApi } from '@fe/app/api/treatment-types.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation, Trans } from 'react-i18next';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import Button from '@fe/app/components/ui/button/Button';
import { ROUTES } from '@fe/app/router/routes';
import Input from '@fe/app/components/form/input/InputField';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { PencilIcon, TaskIcon } from '@fe/app/icons';

export function TreatmentTypesList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchValue);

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
        { replace: true },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    if (searchValue.length === 0 || searchValue.length >= 2) {
      const handler = setTimeout(() => {
        setDebouncedSearch(searchValue);
        updateSearchParams('q', searchValue);
      }, 500);
      return () => clearTimeout(handler);
    }
  }, [searchValue, updateSearchParams]);

  const { data, error, isLoading, isFetchingNextPage, isFetching, hasNextPage, fetchNextPage, refetch } =
    useTreatmentTypes({
      search: debouncedSearch,
    });
  const { isOpen, openModal, closeModal } = useModal();
  const [selectedType, setSelectedType] = useState<TreatmentTypeResponseDto | null>(null);
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const result = useMemo(() => {
    const pages = (data as InfiniteData<Pagination<TreatmentTypeResponseDto>> | undefined)?.pages ?? [];
    const flatItems = pages.flatMap((p) => p.data);

    const seenIds = new Set();
    const uniqueItems = flatItems.filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    });

    return {
      items: uniqueItems,
      total: pages[0]?.meta?.totalCount ?? 0,
    };
  }, [data]);

  const { items, total } = result;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage().then();
      },
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenModal = (item: TreatmentTypeResponseDto) => {
    setSelectedType(item);
    openModal();
  };

  const handleDelete = async () => {
    if (!selectedType?.id) return;
    try {
      await deleteTreatmentTypeApi(String(selectedType.id));
      notifyHelper.success(t('treatmentTypes:title'), t('common:deleted'));
      closeModal();
      setSelectedType(null);
      await queryClient.invalidateQueries({ queryKey: ['treatment-types'], refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['treatment-type'], refetchType: 'all' });
      await queryClient.invalidateQueries({ queryKey: ['treatments'], refetchType: 'all' });
    } catch (e: any) {
      console.error(e);
      let msg = t('common:error');
      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        msg = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }
      notifyHelper.error(t('common:error'), msg);
    }
  };

  return (
    <>
      <PageMeta title="EyesUP" description={t('treatmentTypes:title')} />
      <PageBreadcrumb pageTitle={t('treatmentTypes:title')} />

      <div className="shadow-theme-xs mb-6 flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="relative w-full sm:max-w-md">
            <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-gray-400">
              {isFetching && !isFetchingNextPage ? (
                <SpinnerOne size={18} />
              ) : (
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              )}
            </div>
            <Input
              placeholder={t('common:search')}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="border-gray-100 bg-gray-50 pl-11 focus:bg-white dark:border-gray-800 dark:bg-gray-800/50 dark:focus:bg-gray-800"
            />
            {searchValue && (
              <button
                onClick={() => setSearchValue('')}
                className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-200"
              >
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
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
            <div className="hidden border-r border-gray-100 pr-4 text-right lg:block dark:border-gray-800">
              <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                {t('treatmentTypes:total')}
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{total}</p>
            </div>
            <Button
              variant="primary"
              className="w-full px-6 sm:w-auto"
              onClick={() => navigate(`${ROUTES.TREATMENT_TYPES}/create`)}
            >
              <span className="flex items-center gap-2">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                {t('common:create')}
              </span>
            </Button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="bg-white dark:bg-transparent">
          {isLoading ? (
            <div className="p-6 pt-0">
              <SkeletonList />
            </div>
          ) : error ? (
            <div className="p-10 text-center">
              <div className="inline-flex flex-col items-center">
                <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('common:error')}</h4>
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                  {t('common:retry')}
                </Button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg p-20 text-center text-sm text-gray-500 italic">
              <div className="mb-6 opacity-20">
                <TaskIcon className="mx-auto" width="64" height="64" />
              </div>
              {t('treatmentTypes:notFound')}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((item: TreatmentTypeResponseDto) => (
                <li
                  key={item.id}
                  className="group px-4 py-5 transition-all duration-200 hover:bg-gray-50/50 sm:px-6 dark:hover:bg-white/2"
                >
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div className="flex flex-1 items-center gap-4">
                      <div className="shrink-0">
                        <div className="border-brand-100 bg-brand-50 dark:border-brand-500/20 dark:bg-brand-500/10 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm transition-shadow duration-300 group-hover:shadow-md">
                          <TaskIcon width="24" height="24" className="text-brand-600 dark:text-brand-400" />
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 text-base font-bold text-gray-900 transition-colors dark:text-white">
                            {item.name}
                          </h4>
                          {item.hasDrug && (
                            <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-blue-600 uppercase dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">
                              {t('treatmentTypes:requiresDrug')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end md:self-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                        onClick={() => navigate(`${ROUTES.TREATMENT_TYPES}/edit/${item.id}`)}
                      >
                        <PencilIcon width="16" height="16" className="fill-current" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="hover:bg-error-50! hover:text-error-600! hover:border-error-200! h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                        onClick={() => handleOpenModal(item)}
                      >
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M6.54142 3.7915C6.54142 2.54886 7.54878 1.5415 8.79142 1.5415H11.2081C12.4507 1.5415 13.4581 2.54886 13.4581 3.7915V4.0415H15.6252H16.666C17.0802 4.0415 17.416 4.37729 17.416 4.7915C17.416 5.20572 17.0802 5.5415 16.666 5.5415H16.3752V8.24638V13.2464V16.2082C16.3752 17.4508 15.3678 18.4582 14.1252 18.4582H5.87516C4.63252 18.4582 3.62516 17.4508 3.62516 16.2082V13.2464V8.24638V5.5415H3.3335C2.91928 5.5415 2.5835 5.20572 2.5835 4.7915C2.5835 4.37729 2.91928 4.0415 3.3335 4.0415H4.37516H6.54142V3.7915ZM14.8752 13.2464V8.24638V5.5415H13.4581H12.7081H7.29142H6.54142H5.12516V8.24638V13.2464V16.2082C5.12516 16.6224 5.46095 16.9582 5.87516 16.9582H14.1252C14.5394 16.9582 14.8752 16.6224 14.8752 16.2082V13.2464ZM8.04142 4.0415H11.9581V3.7915C11.9581 3.37729 11.6223 3.0415 11.2081 3.0415H8.79142C8.37721 3.0415 8.04142 3.37729 8.04142 3.7915V4.0415ZM8.3335 7.99984C8.74771 7.99984 9.0835 8.33562 9.0835 8.74984V13.7498C9.0835 14.1641 8.74771 14.4998 8.3335 14.4998C7.91928 14.4998 7.5835 14.1641 7.5835 13.7498V8.74984C7.5835 8.33562 7.91928 7.99984 8.3335 7.99984ZM12.4168 8.74984C12.4168 8.33562 12.081 7.99984 11.6668 7.99984C11.2526 7.99984 10.9168 8.33562 10.9168 8.74984V13.7498C10.9168 14.1641 11.2526 14.4998 11.6668 14.4998C12.081 14.4998 12.4168 14.1641 12.4168 13.7498V8.74984Z"
                            fill="currentColor"
                          />
                        </svg>
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
              {hasNextPage && (
                <li className="border-t border-gray-100 px-4 py-6 dark:border-gray-800">
                  <div ref={sentinelRef} />
                  {isFetchingNextPage && <RowSkeleton />}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>

      <Modal showCloseButton={false} isOpen={isOpen} onClose={closeModal} className="m-4 max-w-[500px]">
        <div className="no-scrollbar relative w-full max-w-[500px] overflow-y-auto rounded-3xl bg-white p-4 lg:p-4 dark:bg-gray-900">
          <div className="px-2 text-center">
            <h4 className="mb-2 text-xl font-semibold text-gray-800 dark:text-white/90">
              {t('treatmentTypes:deleteTitle')}
            </h4>
            <p className="mb-6 text-sm text-gray-500 lg:mb-7 dark:text-gray-400">
              <Trans
                i18nKey="treatmentTypes:deleteConfirm"
                values={{ name: selectedType?.name }}
                components={{ b: <strong /> }}
              />
            </p>
          </div>
          <div className="mt-6 flex items-center justify-center gap-3 px-2">
            <Button size="sm" variant="outline" onClick={closeModal}>
              {t('common:no')}
            </Button>
            <Button size="sm" onClick={handleDelete}>
              {t('common:yes')}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
