import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { PlannedAppointment } from './therapeuticPlanPdf';

interface TherapeuticPlanListProps {
  appointments: PlannedAppointment[];
  onEdit: (appt: PlannedAppointment) => void;
  onRemove: (localId: string) => void;
}

export const TherapeuticPlanList: React.FC<TherapeuticPlanListProps> = ({
  appointments,
  onEdit,
  onRemove,
}) => {
  const { t, i18n } = useTranslation(['therapeuticPlan', 'common']);
  const sorted = [...appointments].sort((a, b) => a.date.localeCompare(b.date));
  const odCount = appointments.filter((a) => a.eye === EyeSide.RIGHT).length;
  const osCount = appointments.filter((a) => a.eye === EyeSide.LEFT).length;

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(i18n.language, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  if (appointments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/50 px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-800/20">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 dark:bg-gray-800">
          <svg className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
        <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
          {t('therapeuticPlanList.emptyPlan')}
        </p>
        <p className="mt-1 text-xs text-gray-400">
          {t('therapeuticPlanList.emptyPlanHint')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Summary bar */}
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/50 px-4 py-2.5 dark:border-gray-800 dark:bg-gray-800/30">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
          {t('therapeuticPlanList.totalPlan')}
        </span>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            OD {odCount}
          </span>
          <span className="text-gray-300 dark:text-gray-600">+</span>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
            OS {osCount}
          </span>
          <span className="text-gray-300 dark:text-gray-600">=</span>
          <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-xs font-bold text-gray-700 dark:bg-gray-700 dark:text-gray-300">
            {appointments.length} {t('therapeuticPlanList.totals')}
          </span>
        </div>
      </div>

      {/* Appointment rows */}
      <div className="flex flex-col gap-1.5 overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        {sorted.map((appt, idx) => {
          const isOD = appt.eye === EyeSide.RIGHT;
          return (
            <div
              key={appt.localId}
              className="group flex items-center gap-3 border-b border-gray-100 px-4 py-2.5 transition-colors hover:bg-gray-50/80 last:border-b-0 dark:border-gray-800 dark:hover:bg-gray-800/30"
            >
              {/* Global number */}
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-[11px] font-bold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                {idx + 1}
              </span>

              {/* Eye badge */}
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold text-white ${
                  isOD ? 'bg-blue-500' : 'bg-emerald-500'
                }`}
              >
                {isOD ? 'OD' : 'OS'}
              </span>

              {/* Date */}
              <span className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-700 capitalize dark:text-gray-300">
                {formatDate(appt.date)}
              </span>

              {/* Time slot */}
              <span className="shrink-0 flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                {appt.timeSlot === TimeSlot.MORNING ? (
                  <><span>☀</span> {t('common:calendar.wizard.morning')}</>
                ) : (
                  <><span>🌙</span> {t('common:calendar.wizard.afternoon')}</>
                )}
              </span>

              {/* Treatment (optional chip) */}
              {appt.typeLabel && (
                <span className="hidden shrink-0 rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-medium text-purple-600 sm:block dark:bg-purple-900/20 dark:text-purple-400">
                  {appt.typeLabel}
                </span>
              )}

              {/* Actions */}
              <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <button
                  onClick={() => onEdit(appt)}
                  className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/20 dark:hover:text-blue-400"
                  title={t('common:edit')}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
                <button
                  onClick={() => onRemove(appt.localId)}
                  className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 dark:hover:text-red-400"
                  title={t('common:remove')}
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
