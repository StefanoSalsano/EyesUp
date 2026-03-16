import { useEffect, useMemo, useRef, useState } from 'react';
import { useDrugs } from '@fe/app/hooks/useDrugs';
import { InfiniteData } from '@tanstack/react-query';
import { DrugResponseDto, Pagination } from '@eyesup/contracts';
import { useNavigate } from 'react-router-dom';
import { useModal } from '@fe/app/hooks/useModal';
import { Modal } from '@fe/app/components/ui/modal';
import { deleteDrugApi } from '@fe/app/api/drugs.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { Trans, useTranslation } from 'react-i18next';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import Button from '@fe/app/components/ui/button/Button';
import { ROUTES } from '@fe/app/router/routes';
import Input from '@fe/app/components/form/input/InputField';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { PillIcon } from '@fe/app/icons';

export function DrugsList() {
    const [searchValue, setSearchValue] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        if (searchValue.length === 0 || searchValue.length >= 3) {
            const handler = setTimeout(() => setDebouncedSearch(searchValue), 500);
            return () => clearTimeout(handler);
        }
    }, [searchValue]);

    const { data, error, isLoading, isFetchingNextPage, isFetching, hasNextPage, fetchNextPage, refetch } = useDrugs({
        search: debouncedSearch,
    });

    const navigate = useNavigate();
    const { isOpen, openModal, closeModal } = useModal();
    const [selectedDrug, setSelectedDrug] = useState<DrugResponseDto | null>(null);
    const { t } = useTranslation();

    const result = useMemo(() => {
        const pages = (data as InfiniteData<Pagination<DrugResponseDto>> | undefined)?.pages ?? [];
        return {
            items: pages.flatMap((p) => p.data),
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

    const handleOpenModal = (drug: DrugResponseDto) => {
        setSelectedDrug(drug);
        openModal();
    };

    const handleDelete = async () => {
        if (!selectedDrug?.id) return;
        try {
            await deleteDrugApi(String(selectedDrug.id));
            notifyHelper.success(t('drugs:delete.title'), t('drugs:delete.success'));
            closeModal();
            setSelectedDrug(null);
            await queryClient.invalidateQueries({ queryKey: ['drugs'] });
        } catch (e) {
            console.error(e);
            notifyHelper.error(t('common:error'), t('drugs:delete.error'));
        }
    };

    return (
        <>
            <PageMeta title="EyesUP" description={t('drugs:page.list')} />
            <PageBreadcrumb pageTitle={t('drugs:page.label')} />

            {/* Filter & Action */}
            <div className="shadow-theme-xs mb-6 flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
                <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                    <div className="relative w-full sm:max-w-md">
                        <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-gray-400">
                            {isFetching && !isFetchingNextPage ? (
                                <SpinnerOne size={18} />
                            ) : (
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="11" cy="11" r="8" />
                                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                            )}
                        </div>
                        <Input
                            placeholder={t('drugs:page.searchPlaceholder')}
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                            className="border-gray-100 bg-gray-50 pl-11 focus:bg-white dark:border-gray-800 dark:bg-gray-800/50 dark:focus:bg-gray-800"
                        />
                        {searchValue && (
                            <button
                                onClick={() => setSearchValue('')}
                                className="absolute top-1/2 right-4 -translate-y-1/2 text-gray-400 transition-colors hover:text-gray-600 dark:hover:text-gray-200"
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        )}
                    </div>

                    <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
                        <div className="hidden border-r border-gray-100 pr-4 text-right lg:block dark:border-gray-800">
                            <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">{t('drugs:page.total_count')}</p>
                            <p className="text-xl font-bold text-gray-900 dark:text-white">{total}</p>
                        </div>
                        <Button variant="primary" className="w-full px-6 sm:w-auto" onClick={() => navigate(`${ROUTES.DRUGS}/create`)}>
                            <span className="flex items-center gap-2">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                                {t('drugs:page.addCta')}
                            </span>
                        </Button>
                    </div>
                </div>
            </div>

            {/* List */}
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
                <div className="bg-white dark:bg-transparent">
                    {isLoading ? (
                        <div className="p-6 pt-0">
                            <SkeletonList />
                        </div>
                    ) : error ? (
                        <div className="p-10 text-center">
                            <div className="inline-flex flex-col items-center">
                                <div className="mb-4 rounded-full bg-red-50 p-4 dark:bg-red-500/10">
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500">
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="12" y1="8" x2="12" y2="12" />
                                        <line x1="12" y1="16" x2="12.01" y2="16" />
                                    </svg>
                                </div>
                                <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('common:error')}</h4>
                                <p className="mb-6 max-w-md text-sm text-gray-500 dark:text-gray-400">{t('drugs:page.errorLoading')}</p>
                                <Button variant="outline" size="sm" onClick={() => refetch()}>
                                    {t('common:retry')}
                                </Button>
                            </div>
                        </div>
                    ) : items.length === 0 ? (
                        <div className="rounded-lg p-20 text-center text-sm text-gray-500 italic">
                            <div className="mb-6 opacity-20">
                                <PillIcon className="mx-auto" width="64" height="64" />
                            </div>
                            {debouncedSearch ? t('drugs:page.emptySearch') : t('drugs:page.empty')}
                        </div>
                    ) : (
                        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                            {items.map((drug: DrugResponseDto) => (
                                <li
                                    key={drug.id}
                                    className="group px-4 py-5 transition-all duration-200 hover:bg-gray-50/50 sm:px-6 dark:hover:bg-white/2"
                                >
                                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                                        {/* Drug Info */}
                                        <div className="flex flex-1 items-start gap-4">
                                            {/* Icon Avatar */}
                                            <div className="shrink-0">
                                                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 shadow-sm transition-shadow duration-300 group-hover:shadow-md dark:border-blue-500/20 dark:bg-blue-500/10">
                                                    <PillIcon
                                                        width="24"
                                                        height="24"
                                                        className="text-blue-600 dark:text-blue-400"
                                                    />
                                                </div>
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="mb-1 flex flex-wrap items-center gap-2">
                                                    <h4 className="text-base font-bold text-gray-900 transition-colors group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-400">
                                                        {drug.name}
                                                    </h4>
                                                    {drug.pharmaceuticalForm && (
                                                        <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-600 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-400">
                                                            {drug.pharmaceuticalForm}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-500 dark:text-gray-400">
                                                    {drug.brand && (
                                                        <span className="flex items-center gap-1.5">
                                                            <span className="font-medium text-gray-400">Marca:</span>
                                                            <span className="font-semibold text-gray-700 dark:text-gray-300">{drug.brand}</span>
                                                        </span>
                                                    )}
                                                    {drug.activeIngredient && (
                                                        <span className="flex items-center gap-1.5 border-gray-200 sm:border-l sm:pl-5 dark:border-gray-700">
                                                            <span className="font-medium text-gray-400">P.A.:</span>
                                                            <span className="font-semibold text-gray-700 dark:text-gray-300">{drug.activeIngredient}</span>
                                                        </span>
                                                    )}
                                                </div>

                                                {drug.purpose && (
                                                    <p className="mt-2 max-w-lg text-xs text-gray-400 dark:text-gray-500 line-clamp-1">
                                                        {drug.purpose}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-3 self-end md:self-center">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(`${ROUTES.DRUGS}/edit/${drug.id}`);
                                                }}
                                            >
                                                <svg className="fill-current" width="18" height="18" viewBox="0 0 18 18" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path fillRule="evenodd" clipRule="evenodd" d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z" />
                                                </svg>
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="hover:bg-error-50! hover:text-error-600! hover:border-error-200! h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleOpenModal(drug);
                                                }}
                                            >
                                                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                    <path fillRule="evenodd" clipRule="evenodd" d="M6.54142 3.7915C6.54142 2.54886 7.54878 1.5415 8.79142 1.5415H11.2081C12.4507 1.5415 13.4581 2.54886 13.4581 3.7915V4.0415H15.6252H16.666C17.0802 4.0415 17.416 4.37729 17.416 4.7915C17.416 5.20572 17.0802 5.5415 16.666 5.5415H16.3752V8.24638V13.2464V16.2082C16.3752 17.4508 15.3678 18.4582 14.1252 18.4582H5.87516C4.63252 18.4582 3.62516 17.4508 3.62516 16.2082V13.2464V8.24638V5.5415H3.3335C2.91928 5.5415 2.5835 5.20572 2.5835 4.7915C2.5835 4.37729 2.91928 4.0415 3.3335 4.0415H4.37516H6.54142V3.7915ZM14.8752 13.2464V8.24638V5.5415H13.4581H12.7081H7.29142H6.54142H5.12516V8.24638V13.2464V16.2082C5.12516 16.6224 5.46095 16.9582 5.87516 16.9582H14.1252C14.5394 16.9582 14.8752 16.6224 14.8752 16.2082V13.2464ZM8.04142 4.0415H11.9581V3.7915C11.9581 3.37729 11.6223 3.0415 11.2081 3.0415H8.79142C8.37721 3.0415 8.04142 3.37729 8.04142 3.7915V4.0415ZM8.3335 7.99984C8.74771 7.99984 9.0835 8.33562 9.0835 8.74984V13.7498C9.0835 14.1641 8.74771 14.4998 8.3335 14.4998C7.91928 14.4998 7.5835 14.1641 7.5835 13.7498V8.74984C7.5835 8.33562 7.91928 7.99984 8.3335 7.99984ZM12.4168 8.74984C12.4168 8.33562 12.081 7.99984 11.6668 7.99984C11.2526 7.99984 10.9168 8.33562 10.9168 8.74984V13.7498C10.9168 14.1641 11.2526 14.4998 11.6668 14.4998C12.081 14.4998 12.4168 14.1641 12.4168 13.7498V8.74984Z" fill="currentColor" />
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

            {/* Delete Modal */}
            <Modal showCloseButton={false} isOpen={isOpen} onClose={closeModal} className="m-4 max-w-[500px]">
                <div className="no-scrollbar relative w-full max-w-[500px] overflow-y-auto rounded-3xl bg-white p-4 lg:p-4 dark:bg-gray-900">
                    <div className="px-2 text-center">
                        <h4 className="mb-2 text-xl font-semibold text-gray-800 dark:text-white/90">
                            {t('drugs:delete.title')}
                        </h4>
                        <p className="mb-6 text-sm text-gray-500 lg:mb-7 dark:text-gray-400">
                            <Trans
                                i18nKey="drugs:delete.areYouSure"
                                values={{ name: selectedDrug?.name }}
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
