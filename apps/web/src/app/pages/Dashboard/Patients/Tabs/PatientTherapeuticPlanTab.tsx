import React from 'react';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot, AppointmentStatus } from '@eyesup/contracts';
import { usePatientAppointments } from '@fe/app/hooks/useAppointments';
import { generateTherapeuticPlanPdf } from '../../Calendar/therapeuticPlanPdf';
import type { PlannedAppointment } from '../../Calendar/therapeuticPlanPdf';

interface PatientTherapeuticPlanTabProps {
  patientId: number;
  patientName: string;
  patientSurname: string;
  fiscalCode?: string;
}

const today = new Date().toISOString().split('T')[0];

export const PatientTherapeuticPlanTab: React.FC<PatientTherapeuticPlanTabProps> = ({
  patientId,
  patientName,
  patientSurname,
  fiscalCode,
}) => {
  // const navigate = useNavigate();
  const { t, i18n } = useTranslation(['therapeuticPlan', 'common']);
  const { data: appointments, isLoading } = usePatientAppointments(patientId, today);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString(i18n.language, {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  const futureAppointments = (appointments || []).filter(
    (a) => a.status === AppointmentStatus.SCHEDULED,
  );

  const odAppointments = futureAppointments.filter((a) => a.eye === EyeSide.RIGHT);
  const osAppointments = futureAppointments.filter((a) => a.eye === EyeSide.LEFT);

  const handlePrint = () => {
    const allAppts: PlannedAppointment[] = futureAppointments.map((a) => ({
      localId: String(a.id),
      patientId: a.patientId,
      eye: a.eye,
      date: a.date,
      timeSlot: a.timeSlot,
      typeId: a.typeId ?? undefined,
      typeLabel: a.treatmentTypeName ?? undefined,
      drugId: a.drugId ?? undefined,
      drugLabel: a.drugName ?? undefined,
      notes: a.notes ?? undefined,
    }));

    generateTherapeuticPlanPdf({
      patientName,
      patientSurname,
      fiscalCode,
      appointments: allAppts,
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-48 items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-brand-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            {t('patientTherapeuticPlanTab.futurePlan')}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {t('patientTherapeuticPlanTab.plannedFrom', { date: new Date().toLocaleDateString(i18n.language) })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/*<button*/}
          {/*  onClick={() => navigate(`${ROUTES.CALENDAR_NEW_PLAN}?patientId=${patientId}`)}*/}
          {/*  className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 active:scale-95"*/}
          {/*>*/}
          {/*  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">*/}
          {/*    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />*/}
          {/*  </svg>*/}
          {/*  {t('patientTherapeuticPlanTab.newPlan')}*/}
          {/*</button>*/}
          {futureAppointments.length > 0 && (
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              {t('patientTherapeuticPlanTab.printPlan')}
            </button>
          )}
        </div>
      </div>

      {futureAppointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50/50 py-16 dark:border-gray-700 dark:bg-gray-800/20">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 dark:bg-gray-800">
            <svg className="h-7 w-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
            {t('patientTherapeuticPlanTab.noAppointments')}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {t('patientTherapeuticPlanTab.createPlanHint')}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* OD Column */}
          <div className="overflow-hidden rounded-2xl border border-blue-200 bg-white dark:border-blue-900 dark:bg-gray-900">
            <div className="flex items-center gap-2 border-b border-blue-100 bg-blue-50/60 px-4 py-3 dark:border-blue-900 dark:bg-blue-900/20">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500 text-xs font-bold text-white">
                OD
              </div>
              <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
                {t('common:rightEye')}
              </span>
              <span className="ml-auto rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                {odAppointments.length} {odAppointments.length === 1 ? t('patientTherapeuticPlanTab.appointmentsCountSingle') : t('patientTherapeuticPlanTab.appointmentsCount')}
              </span>
            </div>

            {odAppointments.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-sm text-gray-400">
                {t('patientTherapeuticPlanTab.noAppointmentsOd')}
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {odAppointments.map((a, idx) => (
                  <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold capitalize text-gray-800 dark:text-gray-200">
                        {formatDate(a.date)}
                      </p>
                      {a.treatmentTypeName && (
                        <p className="text-xs text-gray-400">{a.treatmentTypeName}</p>
                      )}
                    </div>
                    <span className="shrink-0 flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                      {a.timeSlot === TimeSlot.MORNING ? `☀ ${t('common:calendar.wizard.morning')}` : `🌙 ${t('common:calendar.wizard.afternoon')}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* OS Column */}
          <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white dark:border-emerald-900 dark:bg-gray-900">
            <div className="flex items-center gap-2 border-b border-emerald-100 bg-emerald-50/60 px-4 py-3 dark:border-emerald-900 dark:bg-emerald-900/20">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500 text-xs font-bold text-white">
                OS
              </div>
              <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                {t('common:leftEye')}
              </span>
              <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                {osAppointments.length} {osAppointments.length === 1 ? t('patientTherapeuticPlanTab.appointmentsCountSingle') : t('patientTherapeuticPlanTab.appointmentsCount')}
              </span>
            </div>

            {osAppointments.length === 0 ? (
              <div className="flex items-center justify-center py-8 text-sm text-gray-400">
                {t('patientTherapeuticPlanTab.noAppointmentsOs')}
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {osAppointments.map((a, idx) => (
                  <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                      {idx + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold capitalize text-gray-800 dark:text-gray-200">
                        {formatDate(a.date)}
                      </p>
                      {a.treatmentTypeName && (
                        <p className="text-xs text-gray-400">{a.treatmentTypeName}</p>
                      )}
                    </div>
                    <span className="shrink-0 flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                      {a.timeSlot === TimeSlot.MORNING ? `☀ ${t('common:calendar.wizard.morning')}` : `🌙 ${t('common:calendar.wizard.afternoon')}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
