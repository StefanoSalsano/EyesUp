import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuditSearch } from '@fe/app/hooks/useAudit';
import { AuditSearchResult } from '@fe/app/api/audit.api';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';

interface AuditLiveSearchProps {
  excludedIds: number[];
  filters: AuditSearchResult[];
  onSelect: (item: AuditSearchResult) => void;
  onRemove: (id: number) => void;
}

export const AuditLiveSearch: React.FC<AuditLiveSearchProps> = ({
  excludedIds,
  onSelect,
}) => {
  const { t } = useTranslation('audit');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchTerm), 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: rawResults, isLoading } = useAuditSearch(debouncedSearch, excludedIds);

  const results = rawResults?.filter((item) => !excludedIds.includes(item.id));

  const handleSelect = (item: AuditSearchResult) => {
    onSelect(item);
    setSearchTerm('');
    setDebouncedSearch('');
    setIsFocused(false);
  };

  return (
    <div className="flex w-full flex-col gap-4" ref={containerRef}>
      <div className="relative w-full max-w-2xl">
        <div className="relative">
          <div className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-gray-400">
            {isLoading ? (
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
          <input
            type="text"
            className="shadow-theme-xs focus:border-brand-300 focus:ring-brand-500/20 dark:focus:border-brand-800 h-11 w-full appearance-none rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 pl-11 text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:ring-3 focus:outline-hidden dark:border-gray-800 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:bg-gray-800"
            placeholder={t('searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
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
        </div>

        {isFocused && (searchTerm.length > 0 || (results && results.length > 0)) && (
          <div className="animate-in fade-in slide-in-from-top-2 no-scrollbar absolute z-20 mt-2 max-h-72 w-full overflow-y-auto rounded-xl border border-gray-100 bg-white shadow-2xl duration-200 dark:border-gray-800 dark:bg-gray-900">
            {isLoading && !results && (
              <div className="p-6 text-center text-sm text-gray-500">
                <SpinnerOne size={24} className="mx-auto mb-2" />
                {t('loading')}
              </div>
            )}
            {!isLoading && results?.length === 0 && (
              <div className="p-6 text-center text-sm text-gray-500 italic">{t('noResults')}</div>
            )}
            {!isLoading && results && (
              <div className="space-y-1 p-2">
                {results.map((item) => (
                  <div
                    key={item.id}
                    className="hover:bg-primary/5 dark:hover:bg-primary/10 group flex cursor-pointer flex-col rounded-lg p-3 transition-colors"
                    onClick={() => handleSelect(item)}
                  >
                    <span className="group-hover:text-primary text-sm font-semibold text-gray-900 transition-colors dark:text-white">
                      {item.label}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {item.fatherLabel ? `${item.fatherLabel} > ` : ''}
                      {item.listLabel}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
