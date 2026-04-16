import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePatients } from '@fe/app/hooks/usePatients';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, PatientResponseDto } from '@eyesup/contracts';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useModal } from '@fe/app/hooks/useModal';
import { Modal } from '@fe/app/components/ui/modal';
import { deletePatientApi } from '@fe/app/api/patients.api';
import { notifyHelper } from '@fe/app/helpers/notify.helper';
import { queryClient } from '@fe/app/api/http/queryClient';
import { Trans, useTranslation } from 'react-i18next';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import Button from '@fe/app/components/ui/button/Button';
import { ROUTES } from '@fe/app/router/routes';
import Badge from '@fe/app/components/ui/badge/Badge';
import Input from '@fe/app/components/form/input/InputField';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import DatePicker from '@fe/app/components/form/date-picker';
import Select from '@fe/app/components/form/Select';
export function PatientsList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [searchValue, setSearchValue] = useState(searchParams.get('q') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchValue);
  const [hasDraftVisit, setHasDraftVisit] = useState(searchParams.get('draft') === 'true');
  const [startDate, setStartDate] = useState(searchParams.get('start') || '');
  const [endDate, setEndDate] = useState(searchParams.get('end') || '');
  const [sortValue, setSortValue] = useState(searchParams.get('sort') || 'updatedAt_desc');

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

  const [sortBy, sortOrder] = sortValue.split('_');

  // Debounce logic
  useEffect(() => {
    // Only search if empty (reset) or >= 3 chars
    if (searchValue.length === 0 || searchValue.length >= 3) {
      const handler = setTimeout(() => {
        setDebouncedSearch(searchValue);
        updateSearchParams('q', searchValue);
      }, 500);
      return () => clearTimeout(handler);
    }
  }, [searchValue, updateSearchParams]);

  const { data, error, isLoading, isFetchingNextPage, isFetching, hasNextPage, fetchNextPage, refetch } =
    usePatients({
      search: debouncedSearch,
      hasDraftVisit: hasDraftVisit ? true : undefined,
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy,
      sortOrder: sortOrder as 'asc' | 'desc',
    });
  const { isOpen, openModal, closeModal } = useModal();
  const [selectedPatient, setSelectedPatient] = useState<PatientResponseDto | null>(null);
  const { t } = useTranslation();

  // lista piatta
  const result = useMemo(() => {
    const pages = (data as InfiniteData<Pagination<PatientResponseDto>> | undefined)?.pages ?? [];
    const flatItems = pages.flatMap((p) => p.data);

    // Deduplicate items by ID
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

  // infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage().then();
        }
      },
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 }, // prefetch
    );

    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleOpenModal = (patient: PatientResponseDto) => {
    setSelectedPatient(patient); // parametro che vuoi passare
    openModal();
  };

  const handleDelete = async () => {
    if (!selectedPatient?.id) return;

    try {
      await deletePatientApi(String(selectedPatient.id));
      notifyHelper.success(t('patients:delete.title'), t('patients:delete.success'));

      // chiudi modal e pulisci selezionato
      closeModal();
      setSelectedPatient(null);

      // 1) invalida cache → nuova chiamata al BE e lista aggiornata
      await queryClient.invalidateQueries({ queryKey: ['patients'] });
    } catch (e: any) {
      console.error(e);
      let msg = t('patients:delete.error');
      const backendMessage = e?.response?.data?.message;
      if (backendMessage) {
        msg = Array.isArray(backendMessage) ? backendMessage[0] : backendMessage;
      }
      notifyHelper.error(t('error'), msg);
    }
  };

  const handleStartDateChange = useCallback(
    (_: Date[], dateStr: string) => {
      setStartDate(dateStr);
      updateSearchParams('start', dateStr);
    },
    [updateSearchParams],
  );

  const handleEndDateChange = useCallback(
    (_: Date[], dateStr: string) => {
      setEndDate(dateStr);
      updateSearchParams('end', dateStr);
    },
    [updateSearchParams],
  );

  const handleClearDates = useCallback(() => {
    setStartDate('');
    setEndDate('');
    updateSearchParams('start', '');
    updateSearchParams('end', '');
    // Also clear the DOM inputs directly since DatePicker isn't fully controlled
    const startInput = document.getElementById('startDateFilter') as HTMLElement & {
      _flatpickr?: { clear: () => void };
    };
    const endInput = document.getElementById('endDateFilter') as HTMLElement & {
      _flatpickr?: { clear: () => void };
    };
    if (startInput && startInput._flatpickr) startInput._flatpickr.clear();
    if (endInput && endInput._flatpickr) endInput._flatpickr.clear();
  }, [updateSearchParams]);

  return (
    <>
      <PageMeta title="EyesUP" description={t('patients:page.list')} />
      <PageBreadcrumb pageTitle={t('patients:page.label')} />

      {/* Filter & Action Section */}
      <div className="shadow-theme-xs mb-6 flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
        {/* Top Row: Search and Core Actions */}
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
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              )}
            </div>
            <Input
              placeholder={
                t('patients:page.searchPlaceholder') || 'Cerca per nome, cognome o codice fiscale...'
              }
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
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            )}
            {searchValue.length > 0 && searchValue.length < 3 && (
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

          <div className="flex w-full items-center justify-between gap-4 sm:w-auto">
            <div className="hidden border-r border-gray-100 pr-4 text-right lg:block dark:border-gray-800">
              <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                {t('patients:page.total_count')}
              </p>
              <p className="text-xl font-bold text-gray-900 dark:text-white">{total}</p>
            </div>
            <Button
              variant="primary"
              className="w-full px-6 sm:w-auto"
              onClick={() => navigate(`${ROUTES.PATIENTS}/create`)}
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
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                {t('patients:page.addCta')}
              </span>
            </Button>
          </div>
        </div>

        {/* Bottom Row: Additional Filters */}
        <div className="flex flex-col items-start gap-4 border-t border-gray-100 pt-5 sm:flex-row sm:items-center dark:border-gray-800">
          <Button
            size="sm"
            variant={hasDraftVisit ? 'primary' : 'outline'}
            onClick={() => {
              const newValue = !hasDraftVisit;
              setHasDraftVisit(newValue);
              updateSearchParams('draft', newValue);
            }}
            className="shrink-0 rounded-full! transition-all"
          >
            <div className="flex items-center gap-1.5">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill={hasDraftVisit ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              {t('patients:page.draftVisitFilter')}
            </div>
          </Button>

          <div className="hidden h-6 w-px bg-gray-200 sm:block dark:bg-gray-700"></div>

          <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto sm:flex-nowrap">
            <div className="w-full sm:w-44">
              <DatePicker
                id="startDateFilter"
                placeholder={t('patients:page.startDateFilter')}
                defaultDate={startDate || undefined}
                maxDate={endDate || undefined}
                onChange={handleStartDateChange}
              />
            </div>
            <span className="hidden text-gray-400 sm:inline">-</span>
            <div className="w-full sm:w-44">
              <DatePicker
                id="endDateFilter"
                placeholder={t('patients:page.endDateFilter')}
                defaultDate={endDate || undefined}
                minDate={startDate || undefined}
                onChange={handleEndDateChange}
              />
            </div>
            {(startDate || endDate) && (
              <button
                onClick={handleClearDates}
                className="ml-auto text-xs font-semibold text-gray-400 transition-colors hover:text-gray-600 sm:ml-2 dark:hover:text-gray-300"
              >
                {t('patients:page.clear')}
              </button>
            )}
          </div>

          <div className="hidden h-6 w-px bg-gray-200 sm:block dark:bg-gray-700"></div>

          <div className="group relative ml-auto w-full shrink-0 sm:w-64">
            {/* The Select component comes with appearance-none, so we add a custom arrow here that is pointer-events-none */}
            <Select
              options={[
                { value: 'updatedAt_desc', label: t('patients:sort.updatedAt', 'Ultimo aggiornamento') },
                {
                  value: 'lastVisitDate_desc',
                  label: t('patients:sort.lastVisitDate', 'Data ultima visita'),
                },
                { value: 'lastName_asc', label: t('patients:sort.lastName', 'Alfabetico (A-Z)') },
              ]}
              defaultValue={sortValue}
              onChange={(val) => {
                setSortValue(val);
                updateSearchParams('sort', val);
              }}
              className="h-10! border-gray-200! bg-gray-50 py-2! pl-10! text-sm! font-medium transition-colors hover:bg-white dark:border-gray-700/50! dark:bg-gray-800/50 dark:hover:bg-gray-800"
            />
            {/* Sort Icon on the left */}
            <div className="group-hover:text-brand-500 pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400 transition-colors">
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
                <line x1="12" y1="4" x2="12" y2="20"></line>
                <polyline points="18 14 12 20 6 14"></polyline>
              </svg>
            </div>
          </div>
        </div>
      </div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
        <div className="bg-white dark:bg-transparent">
          {isLoading && !items.length ? (
            <div className="p-6">
              <SkeletonList />
            </div>
          ) : error ? (
            <div className="p-10 text-center">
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
                  {error.message ?? t('patients:page.errorLoading')}
                </p>
                <Button variant="outline" size="sm" onClick={() => refetch()}>
                  {t('retry')}
                </Button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-lg p-20 text-center text-sm text-gray-500 italic">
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
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
              </div>
              {debouncedSearch ? t('patients:page.emptySearch') : t('patients:page.empty')}
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {items.map((p: PatientResponseDto) => (
                <li
                  key={p.id}
                  className="group cursor-pointer px-4 py-5 transition-all duration-200 hover:bg-gray-50/50 sm:px-6 dark:hover:bg-white/2"
                  onClick={() => navigate(`${ROUTES.PATIENTS}/${p.id}`)}
                >
                  <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                    {/* Patient Info Group */}
                    <div className="flex flex-1 items-start gap-4">
                      {/* Avatar With Initials */}
                      <div className="shrink-0">
                        <div className="bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20 flex h-14 w-14 items-center justify-center rounded-2xl border shadow-sm transition-shadow duration-300 group-hover:shadow-md">
                          <span className="text-brand-600 dark:text-brand-400 text-xl font-bold tracking-wider uppercase">
                            {p.surname?.[0]}
                            {p.name?.[0]}
                          </span>
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-3">
                          <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 text-lg font-bold text-gray-900 transition-colors dark:text-white">
                            {p.surname} {p.name}
                          </h4>
                          {p.gender && (
                            <Badge
                              color={['m', 'male'].includes(p.gender.toLowerCase()) ? 'info' : 'warning'}
                              variant="light"
                              size="sm"
                              className="rounded-md px-2 py-0.5 text-[10px] font-bold uppercase"
                            >
                              {t(
                                `forms:patients.gender.options.${
                                  p.gender.toLowerCase() === 'm'
                                    ? 'male'
                                    : p.gender.toLowerCase() === 'f'
                                      ? 'female'
                                      : p.gender.toLowerCase()
                                }`,
                                { defaultValue: p.gender },
                              )}
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-col gap-x-6 gap-y-1.5 text-sm text-gray-500 sm:flex-row sm:items-center dark:text-gray-400">
                          {p.fiscalCode && (
                            <span className="flex items-center gap-1.5 whitespace-nowrap">
                              <span className="font-medium text-gray-400">
                                {t('patients:page.fields.fiscalCode')}:
                              </span>
                              <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold tracking-tighter text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                {p.fiscalCode}
                              </code>
                            </span>
                          )}
                          {p.birthDate && (
                            <span className="flex items-center gap-1.5 border-gray-200 whitespace-nowrap sm:border-l sm:pl-6 dark:border-gray-700">
                              <span className="font-medium text-gray-400">
                                {t('patients:page.fields.birthDate')}:
                              </span>
                              <span className="font-semibold text-gray-700 dark:text-gray-300">
                                {new Date(p.birthDate).toLocaleDateString()}
                              </span>
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-5">
                          {p.phoneMain && (
                            <a
                              href={`tel:${p.phoneMain}`}
                              className="hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-2 text-xs font-semibold text-gray-500 transition-colors"
                            >
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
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
                                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                                </svg>
                              </div>
                              {p.phoneMain}
                            </a>
                          )}
                          {p.email && (
                            <a
                              href={`mailto:${p.email}`}
                              className="hover:text-brand-600 dark:hover:text-brand-400 flex items-center gap-2 text-xs font-semibold text-gray-500 transition-colors"
                            >
                              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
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
                                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                  <polyline points="22,6 12,13 2,6"></polyline>
                                </svg>
                              </div>
                              {p.email}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons Group */}
                    <div className="flex items-center gap-3 self-end md:self-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`${ROUTES.PATIENTS}/edit/${p.id}`);
                        }}
                      >
                        <svg
                          className="fill-current"
                          width="18"
                          height="18"
                          viewBox="0 0 18 18"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z"
                          />
                        </svg>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="hover:bg-error-50! hover:text-error-600! hover:border-error-200! h-10 w-10 min-w-10! rounded-xl border-gray-200 p-0! dark:border-gray-700"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenModal(p);
                        }}
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 20 20"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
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
              {t('patients:delete.title')}
            </h4>
            <p className="mb-6 text-sm text-gray-500 lg:mb-7 dark:text-gray-400">
              <Trans
                i18nKey="patients:delete.areYouSure"
                values={{ name: selectedPatient?.name, surname: selectedPatient?.surname }}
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
