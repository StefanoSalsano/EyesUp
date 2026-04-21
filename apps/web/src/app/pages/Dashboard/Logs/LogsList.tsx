import { useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuditLogs } from '@fe/app/hooks/useAuditLogs';
import PageMeta from '../../../components/common/PageMeta';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';
import Badge from '../../../components/ui/badge/Badge';

export function LogsList() {
  const { t } = useTranslation();
  const {
    data,
    error,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
    status,
  } = useAuditLogs();

  const observerElem = useRef<HTMLDivElement | null>(null);

  const handleObserver = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const target = entries[0];
      if (target.isIntersecting && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    },
    [fetchNextPage, hasNextPage, isFetchingNextPage],
  );

  useEffect(() => {
    const element = observerElem.current;
    const observer = new IntersectionObserver(handleObserver, { threshold: 1.0 });

    if (element) observer.observe(element);

    return () => {
      if (element) observer.unobserve(element);
    };
  }, [handleObserver]);

  if (status === 'error') {
    return (
      <div className="flex h-full flex-col items-center justify-center p-20">
        <h4 className="mb-2 text-lg font-bold text-red-500">{t('common:error')}</h4>
        <p className="text-sm text-gray-500">
          {(error as Error)?.message || t('logs:state.error')}
        </p>
      </div>
    );
  }

  const logs = data?.pages.flatMap((page) => page.data) || [];

  return (
    <>
      <PageMeta title={`EyesUP | ${t('logs:page.title')}`} description={t('logs:page.description')} />
      <PageBreadcrumb pageTitle={t('logs:page.title')} />

      <div className="space-y-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-white/3">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t('logs:history.title')}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">{t('logs:history.description')}</p>
            </div>
            {isFetching && !isFetchingNextPage && <SpinnerOne size={24} />}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500 dark:text-gray-400">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-700 uppercase dark:bg-gray-800 dark:text-gray-300">
                <tr>
                  <th scope="col" className="rounded-tl-lg px-6 py-4">
                    {t('logs:table.header.dateTime')}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t('logs:table.header.role')}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t('logs:table.header.user')}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t('logs:table.header.entity')}
                  </th>
                  <th scope="col" className="px-6 py-4">
                    {t('logs:table.header.entityId')}
                  </th>
                  <th scope="col" className="rounded-tr-lg px-6 py-4">
                    {t('logs:table.header.action')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="group transition-colors hover:bg-gray-50/50 dark:hover:bg-gray-800/50"
                  >
                    <td className="px-6 py-4 font-medium whitespace-nowrap text-gray-900 dark:text-gray-100">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-700/10 ring-inset dark:bg-blue-400/10 dark:text-blue-400 dark:ring-blue-400/30">
                        {log.user?.role || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {log.user?.name || log.user?.surname
                        ? `${log.user.name || ''} ${log.user.surname || ''}`.trim()
                        : t('logs:user.placeholder', { id: log.userId })}
                    </td>
                    <td className="px-6 py-4 capitalize">
                      {t(`logs:entities.${log.entityType}`, { defaultValue: log.entityType })}
                    </td>
                    <td className="px-6 py-4">
                      <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                        {log.entityId}
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        color={
                          log.action === 'delete' || log.action === 'DELETE_CONSENT'
                            ? 'error'
                            : log.action === 'create' || log.action === 'UPLOAD_CONSENT'
                              ? 'success'
                              : log.action === 'update'
                                ? 'warning'
                                : 'light'
                        }
                        variant="light"
                        className="rounded-md px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase shadow-sm"
                      >
                        {t(`logs:actions.${log.action}`, { defaultValue: log.action })}
                      </Badge>
                    </td>
                  </tr>
                ))}

                {logs.length === 0 && !isFetching && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                      {t('logs:state.empty')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div
            ref={observerElem}
            className="mt-6 flex h-10 w-full items-center justify-center p-4 transition-all"
          >
            {isFetchingNextPage ? (
              <div className="flex flex-col items-center gap-2">
                <SpinnerOne size={24} />
                <span className="text-xs text-gray-400">{t('logs:state.loadingPrev')}</span>
              </div>
            ) : hasNextPage ? (
              <span className="text-xs text-gray-400">{t('logs:state.scrollMore')}</span>
            ) : (
              logs.length > 0 && <span className="text-xs text-gray-400">{t('logs:state.allLoaded')}</span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
