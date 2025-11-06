import { useEffect, useMemo, useRef } from 'react';
import { usePatients } from '../../../hooks/usePatients';
import { InfiniteData } from '@tanstack/react-query';
import { Pagination, PatientPublic } from '@eyesup/contracts';
import PageMeta from '../../../components/common/PageMeta';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';
import Button from '../../../components/ui/button/Button';
import { useNavigate } from 'react-router-dom';

export function PatientsList() {
  const { data, error, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = usePatients();
  const navigate = useNavigate();

  // lista piatta
  const items = useMemo<PatientPublic[]>(
    () => ((data as InfiniteData<Pagination<PatientPublic>> | undefined)?.pages ?? [])
      .flatMap(p => p.data),
    [data]
  );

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

  if (isLoading) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-xl font-semibold">Pazienti</h1>
        <SkeletonList />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">Pazienti</h1>
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="font-medium text-red-700">Errore</p>
          <p className="mt-1 text-sm text-red-700/80">{String(error.message ?? 'Errore')}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center rounded-md border px-3 py-1.5 text-sm hover:bg-red-100"
          >
            Riprova
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description="Lista dei pazienti" />
      <PageBreadcrumb pageTitle="Pazienti" />
      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex items-center justify-between border-b p-5 lg:p-6">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">Lista dei pazienti</h3>
          <Button
            variant="primary"
            onClick={() => navigate('/patients/create')}
          >
            Aggiungi un Paziente
          </Button>
        </div>
        <div className="space-y-6">
          {items.length === 0 ? (
            <div className="text-muted-foreground rounded-lg border p-6 text-sm">
              Nessun paziente trovato.
            </div>
          ) : (
            <ul className="divide-y border-b bg-white">
              {items.map((p: any) => (
                <li key={p.id} className="hover:bg-muted/40 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        {p.surname} {p.name}
                      </p>
                    </div>
                    <button className="text-sm underline decoration-dotted">Dettagli</button>
                  </div>
                </li>
              ))}
              {hasNextPage && (
                <li className="px-4 py-3">
                  <div ref={sentinelRef} />
                  {isFetchingNextPage && <RowSkeleton />}
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

/* --- UI helpers --- */

function SkeletonList() {
  return (
    <ul className="divide-y rounded-lg border bg-white">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i}>
          <RowSkeleton />
        </li>
      ))}
    </ul>
  );
}

function RowSkeleton() {
  return (
    <div className="px-4 py-3">
      <div className="bg-muted h-4 w-40 animate-pulse rounded" />
      <div className="bg-muted/70 mt-2 h-3 w-24 animate-pulse rounded" />
    </div>
  );
}
