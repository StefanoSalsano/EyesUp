import { useRef, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useVisits } from '@fe/app/hooks/useVisits';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, VisitResponseDto } from '@eyesup/contracts';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import { RowSkeleton } from '@fe/app/helpers/ui/RowSkeleton';
import Badge from '@fe/app/components/ui/badge/Badge';

interface Props {
  patientId: number;
}

export function PatientVisitsTab({ patientId }: Props) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, error, refetch } = useVisits({
    patientId,
  });

  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Flatten the pages and group by year
  const groupedVisits = useMemo(() => {
    const pages = (data as InfiniteData<Pagination<VisitResponseDto>> | undefined)?.pages ?? [];
    const flatVisits = pages.flatMap((p) => p.data);

    const groups: { [year: string]: VisitResponseDto[] } = {};
    flatVisits.forEach((visit) => {
      const year = new Date(visit.date).getFullYear().toString();
      if (!groups[year]) groups[year] = [];
      groups[year].push(visit);
    });

    // Sort years descending
    return Object.entries(groups).sort(([yearA], [yearB]) => parseInt(yearB) - parseInt(yearA));
  }, [data]);

  const hasVisits = groupedVisits.length > 0;

  // Infinite scroll observer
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
      { root: null, rootMargin: '0px 0px 400px 0px', threshold: 0 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <SpinnerOne />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-3xl border border-red-100 bg-red-50 p-10 text-center dark:border-red-900/20 dark:bg-red-900/10">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/20">
          <svg
            className="h-6 w-6 text-red-600 dark:text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h4 className="mb-2 text-lg font-bold text-gray-900 dark:text-white">{t('error')}</h4>
        <p className="mb-6 text-gray-500 dark:text-gray-400">{error.message}</p>
        <button
          onClick={() => refetch()}
          className="rounded-xl bg-red-600 px-6 py-2 text-sm font-bold text-white transition-colors hover:bg-red-700"
        >
          {t('retry')}
        </button>
      </div>
    );
  }

  if (!hasVisits) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/30 p-16 text-center dark:border-gray-800 dark:bg-gray-900/20">
        <div className="mb-4 text-gray-300 dark:text-gray-700">
          <svg className="mx-auto h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <h3 className="mb-1 text-xl font-bold text-gray-900 dark:text-white">
          {t('patients:page.noVisits')}
        </h3>
        <p className="text-gray-500 dark:text-gray-400">{t('patients:page.noVisits')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {groupedVisits.map(([year, visits]) => (
        <div key={year} className="relative">
          {/* Year Header */}
          <div className="sticky top-16 z-10 mb-4 flex items-center gap-4 bg-gray-50/80 py-3 backdrop-blur-md lg:top-[72px] dark:bg-gray-900/80">
            <h3 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">{year}</h3>
            <div className="h-px flex-1 bg-linear-to-r from-gray-200 to-transparent dark:from-gray-800"></div>
            <Badge variant="light" color="info" className="font-bold lowercase">
              {visits.length} {visits.length === 1 ? t('visit') : t('visits')}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {visits.map((visit) => {
              const visitDate = new Date(visit.date);
              const day = visitDate.getDate();
              const month = visitDate.toLocaleString('default', { month: 'short' });
              const weekday = visitDate.toLocaleString('default', { weekday: 'long' });

              return (
                <div
                  key={visit.id}
                  className="group hover:shadow-brand-500/5 hover:border-brand-200 dark:hover:border-brand-500/30 relative cursor-pointer rounded-3xl border border-gray-100 bg-white p-5 transition-all duration-300 hover:shadow-xl dark:border-gray-800 dark:bg-gray-800/40"
                  onClick={() => {
                    navigate(`/patients/${patientId}/visits/${visit.id}`);
                  }}
                >
                  <div className="flex items-start gap-5">
                    {/* Date Box */}
                    <div className="bg-brand-50 dark:bg-brand-500/10 border-brand-100 dark:border-brand-500/20 group-hover:bg-brand-500 group-hover:border-brand-500 flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl border transition-colors duration-300">
                      <span className="text-brand-600 dark:text-brand-400 mb-1 text-[11px] leading-none font-black tracking-widest uppercase group-hover:text-white">
                        {month}
                      </span>
                      <span className="text-brand-700 text-2xl leading-none font-black group-hover:text-white dark:text-white">
                        {day}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <h4 className="group-hover:text-brand-600 dark:group-hover:text-brand-400 font-bold text-gray-900 capitalize transition-colors dark:text-white">
                          {weekday}
                        </h4>
                        {visit.status && (
                          <Badge
                            size="sm"
                            variant="light"
                            color="info"
                            className={`text-[10px] font-black tracking-tighter uppercase ${visit.status === 'closed' ? 'text-red-500' : ''}`}
                          >
                            {t(visit.status)}
                          </Badge>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                          <svg
                            className="h-4 w-4 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <span>
                            {`${t('patients:page.lastUpdate')}: ${new Date(visit.updatedAt).toLocaleDateString()} ${t('at')} ${new Date(visit.updatedAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`}
                          </span>
                        </div>
                        {/* You could add more info here like doctor name, reason, etc */}
                      </div>
                    </div>

                    <div className="shrink-0 self-center">
                      <div className="group-hover:text-brand-500 group-hover:border-brand-200 dark:group-hover:border-brand-500/30 flex h-10 w-10 items-center justify-center rounded-full border border-gray-100 text-gray-300 transition-all dark:border-gray-800">
                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {/* Infinite Scroll Loader */}
      {hasNextPage && (
        <div className="flex justify-center border-t border-gray-100 p-8 dark:border-gray-800">
          <div ref={sentinelRef} />
          {isFetchingNextPage && <RowSkeleton />}
        </div>
      )}
    </div>
  );
}
