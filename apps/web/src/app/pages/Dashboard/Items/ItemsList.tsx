import PageMeta from '@fe/app/components/common/PageMeta';
import PageBreadcrumb from '@fe/app/components/common/PageBreadCrumb';
import ComponentCard from '@fe/app/components/common/ComponentCard';
import { useTranslation } from 'react-i18next';
import ItemsTable from '@fe/app/components/tables/ItemsTable';
import { useEffect, useMemo, useRef } from 'react';
import { InfiniteData } from '@tanstack/react-query';
import { ItemResponse, Pagination } from '@eyesup/contracts';
import { useItems } from '@fe/app/hooks/useItems';
import { SkeletonList } from '@fe/app/helpers/ui/SkeletonList';
import { useItemTree } from '@fe/app/hooks/useItemTree';

export function ItemsList() {
  const { data, error, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = useItems();

  const { data:tree } = useItemTree(1);

  console.log('eee', tree);

  const { t } = useTranslation();

  // lista piatta
  const items = useMemo<ItemResponse[]>(
    () => ((data as InfiniteData<Pagination<ItemResponse>> | undefined)?.pages ?? []).flatMap((p) => p.data),
    [data],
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
        <h1 className="mb-4 text-xl font-semibold">{t('patients:page.label')}</h1>
        <SkeletonList />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-xl font-semibold">{t('patients:page.label')}</h1>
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
      </div>
    );
  }

  return (
    <>
      <PageMeta title="EyesUP" description={t('items:page.list')} />
      <PageBreadcrumb pageTitle={t('items:page.label')} />
      <div className="space-y-6">
        <ComponentCard title={t('items:page.list')}>
          <ItemsTable items={items} />
        </ComponentCard>
      </div>
    </>
  );
}
