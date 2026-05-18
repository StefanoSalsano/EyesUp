import React from 'react';
import { useTranslation } from 'react-i18next';
import { PatientResponseDto } from '@eyesup/contracts';
import { Table, TableBody, TableCell, TableHeader, TableRow } from '@fe/app/components/ui/table';

interface AuditResultsProps {
  patients: PatientResponseDto[];
  isLoading: boolean;
}

export const AuditResults: React.FC<AuditResultsProps> = ({ patients, isLoading }) => {
  const { t } = useTranslation('audit');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="border-primary h-10 w-10 animate-spin rounded-full border-4 border-t-transparent"></div>
          <span className="text-sm text-gray-500 dark:text-gray-400">{t('loading')}</span>
        </div>
      </div>
    );
  }

  if (!patients || patients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="mb-4 rounded-full bg-gray-100 p-4 dark:bg-gray-800">
          <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <p className="text-lg font-medium text-gray-900 dark:text-white">{t('noResults')}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-white/3">
      <Table className="min-w-[1000px] table-fixed border-collapse">
        <TableHeader className="bg-gray-50 dark:bg-gray-800/50">
          <TableRow>
            <TableCell isHeader className="w-[35%] px-5 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white border-r border-b border-gray-200 dark:border-gray-800 truncate min-w-0">
              {t('columns.patient')}
            </TableCell>
            <TableCell isHeader className="w-[10%] px-5 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white border-r border-b border-gray-200 dark:border-gray-800 truncate min-w-0">
              {t('columns.gender')}
            </TableCell>
            <TableCell isHeader className="w-[15%] px-5 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white border-r border-b border-gray-200 dark:border-gray-800 truncate min-w-0">
              {t('columns.birthDate')}
            </TableCell>
            <TableCell isHeader className="w-[25%] px-5 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white border-r border-b border-gray-200 dark:border-gray-800 truncate min-w-0">
              {t('columns.email')}
            </TableCell>
            <TableCell isHeader className="w-[15%] px-5 py-4 text-start text-xs font-semibold uppercase tracking-wider text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 truncate min-w-0">
              {t('columns.phone')}
            </TableCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((p) => (
            <TableRow key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-white/2 transition-colors duration-150">
              <TableCell className="px-5 py-4 text-start border-r border-b border-gray-100 dark:border-gray-800 min-w-0">
                <div className="flex flex-col min-w-0">
                  <span className="font-bold text-gray-900 dark:text-white text-sm truncate">
                    {p.surname} {p.name}
                  </span>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500 font-medium truncate uppercase">
                    {p.fiscalCode || '-'}
                  </span>
                </div>
              </TableCell>
              <TableCell className="px-5 py-4 text-start text-sm text-gray-600 dark:text-gray-400 border-r border-b border-gray-100 dark:border-gray-800 min-w-0">
                <div className="truncate">
                  {p.gender ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200">
                        {t(`genders.${p.gender}`, { defaultValue: p.gender })}
                    </span>
                  ) : '-'}
                </div>
              </TableCell>
              <TableCell className="px-5 py-4 text-start text-sm text-gray-600 dark:text-gray-400 border-r border-b border-gray-100 dark:border-gray-800 truncate min-w-0">
                {p.birthDate ? new Date(p.birthDate).toLocaleDateString() : '-'}
              </TableCell>
              <TableCell className="px-5 py-4 text-start text-sm text-gray-600 dark:text-gray-400 border-r border-b border-gray-100 dark:border-gray-800 min-w-0">
                <div className="truncate" title={p.email || ''}>
                  {p.email || '-'}
                </div>
              </TableCell>
              <TableCell className="px-5 py-4 text-start text-sm text-gray-600 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800 min-w-0">
                <div className="truncate" title={p.phoneMain || ''}>
                  {p.phoneMain || '-'}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};
