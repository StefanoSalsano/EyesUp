import PageMeta from '../../../components/common/PageMeta';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';
import ComponentCard from '../../../components/common/ComponentCard';
import { useTranslation } from 'react-i18next';
import ItemsTable from '../../../components/tables/ItemsTable';
import { useEffect, useMemo, useRef } from 'react';
import { InfiniteData } from '@tanstack/react-query';
import { ItemResponse, Pagination } from '@eyesup/contracts';
import { useItems } from '../../../hooks/useItems';

export function ItemsList() {
  const { data, error, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage, refetch } = useItems();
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

  console.log('ciao', items);

  return (
    <>
      <PageMeta title="EyesUP" description={t('items:page.list')} />
      <PageBreadcrumb pageTitle={t('items:page.label')} />
      <div className="space-y-6">
        <ComponentCard title={t('items:page.list')}>
          <ItemsTable />
        </ComponentCard>
      </div>
    </>
  );
}
