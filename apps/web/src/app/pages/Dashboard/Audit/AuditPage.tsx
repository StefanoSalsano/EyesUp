import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuditLiveSearch } from './AuditLiveSearch';
import { AuditResults } from './AuditResults';
import { useAuditPatients, useAuditExport } from '@fe/app/hooks/useAudit';
import { AuditSearchResult } from '@fe/app/api/audit.api';
import PageBreadcrumb from '../../../components/common/PageBreadCrumb';
import PageMeta from '../../../components/common/PageMeta';
import Button from '../../../components/ui/button/Button';

export const AuditPage: React.FC = () => {
  const { t } = useTranslation('audit');

  const [filters, setFilters] = useState<AuditSearchResult[]>([]);
  const [page, setPage] = useState(1);
  const limit = 20;

  const valueDefIds = filters.map(f => f.id);

  const { data: resultData, isLoading } = useAuditPatients(valueDefIds, page, limit);
  const { mutate: exportCsv, isPending: isExporting } = useAuditExport();

  const handleSelectFilter = (item: AuditSearchResult) => {
    setFilters(prev => [...prev, item]);
    setPage(1); // Reset to first page on new filter
  };

  const handleRemoveFilter = (id: number) => {
    setFilters(prev => prev.filter(f => f.id !== id));
    setPage(1); // Reset to first page on remove filter
  };

  const handleExport = () => {
    exportCsv(valueDefIds);
  };

  return (
    <>
      <PageMeta title={`EyesUP | ${t('title')}`} description={t('title')} />
      <PageBreadcrumb pageTitle={t('title')} />

      <div className="space-y-6">
        <div className="shadow-theme-xs flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/3">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="w-full max-w-2xl">
              <AuditLiveSearch
                excludedIds={valueDefIds}
                onSelect={handleSelectFilter}
                filters={filters}
                onRemove={handleRemoveFilter}
              />
            </div>
            {resultData && (
              <div className="hidden pl-6 text-right lg:block">
                <p className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                  {t('patients', { defaultValue: 'pazienti' })}
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {resultData.meta.totalCount}
                </p>
              </div>
            )}
          </div>

          {filters.length > 0 && (
            <div className="animate-in fade-in flex flex-wrap gap-2 border-t border-gray-100 pt-5 duration-300 dark:border-gray-800">
              {filters.map((f) => (
                <div
                  key={f.id}
                  className="bg-primary/10 dark:bg-primary/20 text-primary border-primary/20 hover:border-primary/40 group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 transition-all"
                >
                  <div className="flex flex-col leading-tight">
                    <span className="text-xs font-bold">{f.label}</span>
                    <span className="text-[10px] opacity-70">
                      {f.fatherLabel ? `${f.fatherLabel} > ` : ''}
                      {f.listLabel}
                    </span>
                  </div>
                  <button
                    className="hover:bg-primary/20 rounded-full p-0.5 transition-colors"
                    onClick={() => handleRemoveFilter(f.id)}
                  >
                    <svg
                      width="12"
                      height="12"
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
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-0 shadow-sm dark:border-gray-800 dark:bg-white/3">
          <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4 dark:border-gray-800">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              {t('columns.results', { defaultValue: 'Risultati' })}
            </h3>
            {resultData && resultData.data.length > 0 && (
              <Button
                onClick={handleExport}
                disabled={isExporting}
                variant="outline"
                size="sm"
                className="text-nowrap"
              >
                {isExporting ? (
                  <span className="loading loading-spinner loading-xs mr-2"></span>
                ) : (
                  <svg className="mr-2 h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                )}
                {t('exportCsv')}
              </Button>
            )}
          </div>
          <div className="p-4 sm:p-6">
            <AuditResults patients={resultData?.data || []} isLoading={isLoading} />

            {/* Premium Pagination Controls */}
            {resultData && resultData.meta && resultData.meta.pageCount > 1 && (
              <div className="mt-6 flex flex-col items-center justify-between gap-4 px-2 sm:flex-row">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Mostrando pagina <span className="font-medium text-gray-900 dark:text-white">{page}</span>{' '}
                  di{' '}
                  <span className="font-medium text-gray-900 dark:text-white">
                    {resultData.meta.pageCount}
                  </span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-800 dark:bg-white/5 dark:text-gray-400 dark:hover:bg-white/10"
                    disabled={resultData.meta.isFirstPage}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>

                  <div className="flex items-center gap-1">
                    <span className="text-sm font-medium sm:hidden">
                      {page} / {resultData.meta.pageCount}
                    </span>
                  </div>

                  <button
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-800 dark:bg-white/5 dark:text-gray-400 dark:hover:bg-white/10"
                    disabled={resultData.meta.isLastPage}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
