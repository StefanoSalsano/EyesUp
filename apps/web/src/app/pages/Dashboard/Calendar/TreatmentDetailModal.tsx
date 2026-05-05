import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { CalendarTreatmentDto } from '@eyesup/contracts';
import { Modal } from '@fe/app/components/ui/modal';
import { ROUTES } from '@fe/app/router/routes';
import {
  UserIcon,
  EyeIcon,
  InfoIcon,
  WarningIcon,
  PillIcon,
  CheckCircleIcon,
  CloseIcon,
} from '@fe/app/icons';
import { usePatientAppointments } from '@fe/app/hooks/useAppointments';
import { clsx } from 'clsx';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';

interface TreatmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: CalendarTreatmentDto | null;
  onScheduleNext?: (
    date: Date,
    eye: EyeSide,
    typeId?: number,
    treatmentTypeName?: string | null,
    drugId?: number,
    drugName?: string | null,
    timeSlot?: TimeSlot,
  ) => void;
}

export const TreatmentDetailModal: React.FC<TreatmentDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  onScheduleNext,
}) => {
  const { t } = useTranslation('common');

  // Next appointment state
  const [nextDate, setNextDate] = useState<Date>(new Date());

  // Fetch future appointments for warnings
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data: futureAppointments } = usePatientAppointments(
    isOpen && event ? event.patientId : undefined,
    today.toISOString(),
  );

  useEffect(() => {
    if (isOpen && event && event.date) {
      const initialNext = new Date(event.date);
      initialNext.setDate(initialNext.getDate() + 28); // Default +4 weeks
      setNextDate(initialNext);
    }
  }, [isOpen, event]);

  const isBeforeTreatment = (date: Date) => {
    if (!event) return false;
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const treatmentDate = new Date(event.date);
    treatmentDate.setHours(0, 0, 0, 0);
    return d.getTime() < treatmentDate.getTime();
  };

  const handleAdjustDate = (amount: number, unit: 'days' | 'weeks') => {
    if (!event) return;
    setNextDate((prev) => {
      const newDate = new Date(prev);
      if (unit === 'weeks') {
        newDate.setDate(newDate.getDate() + amount * 7);
      } else {
        newDate.setDate(newDate.getDate() + amount);
      }

      // Don't allow dates before the treatment date
      if (isBeforeTreatment(newDate)) {
        return new Date(event.date);
      }
      return newDate;
    });
  };

  const warning = useMemo(() => {
    if (!futureAppointments || !event) return null;

    let warningMsg = null;

    for (const app of futureAppointments) {
      const appDate = new Date(app.date);
      appDate.setHours(0, 0, 0, 0);

      const nextDateZero = new Date(nextDate);
      nextDateZero.setHours(0, 0, 0, 0);

      const diffTime = Math.abs(appDate.getTime() - nextDateZero.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (app.eye === event.eye) {
        if (diffDays < 28) {
          warningMsg = t(
            'calendar.warningSameEye',
            'Attenzione: un appuntamento per lo stesso occhio ({{eye}}) è previsto a meno di 28 giorni di distanza ({{days}} giorni).',
            {
              eye: event.eye === EyeSide.RIGHT ? 'OD' : 'OS',
              days: diffDays,
            },
          );
          break;
        }
      } else {
        if (diffDays < 12) {
          warningMsg = t(
            'calendar.warningOtherEye',
            "Attenzione: un appuntamento per l'altro occhio è previsto a meno di 12 giorni di distanza ({{days}} giorni).",
            {
              days: diffDays,
            },
          );
        }
      }
    }

    return warningMsg;
  }, [futureAppointments, nextDate, event, t]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-full max-w-xl overflow-hidden rounded-4xl p-0">
      {!event ? (
        <div className="flex h-64 items-center justify-center bg-white dark:bg-gray-900">
          <SpinnerOne size={40} />
        </div>
      ) : (
        <>
          {/* Header with Background Accent */}
          <div className="relative bg-white p-8 pb-6 dark:bg-green-500/5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-5">
                {/* Date Badge */}
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-4 border-white bg-green-600 shadow-xl dark:border-gray-800">
                  <span className="text-[10px] leading-none font-black text-white/80 uppercase">
                    {new Date(event.date).toLocaleString('it-IT', { month: 'short' })}
                  </span>
                  <span className="mt-1 text-2xl leading-none font-black text-white">{new Date(event.date).getDate()}</span>
                </div>
                <div>
                  <h3 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">
                    {t('calendar.treatmentDetails', 'Dettagli Trattamento')}
                  </h3>
                  <p className="text-sm font-medium text-gray-500 capitalize dark:text-gray-400">
                    {new Date(event.date).toLocaleDateString('it-IT', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6 p-8 pt-2">
            {/* Main Info Grid */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Patient Card */}
              <div className="col-span-full rounded-3xl border border-gray-100 bg-gray-50/50 p-5 dark:border-gray-800 dark:bg-gray-900/40">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
                    <UserIcon className="h-6 w-6" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                      {t('calendar.patient', 'Paziente')}
                    </p>
                    <Link to={`${ROUTES.PATIENTS}/${event.patientId}`} className="group flex items-center gap-1.5">
                      <span className="group-hover:text-brand-600 dark:group-hover:text-brand-400 text-lg font-bold text-gray-900 transition-colors dark:text-white">
                        {event.patientName} {event.patientSurname}
                      </span>
                      <svg
                        className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Eye & Info */}
              <div
                className={clsx('col-span-full rounded-3xl border p-5 shadow-sm', {
                  'border-green-200/60 bg-green-50/30 dark:border-green-900/40 dark:bg-green-500/5':
                    event.eye === EyeSide.LEFT,
                  'border-blue-200 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-900/10': event.eye === EyeSide.RIGHT,
                })}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={clsx(
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-50 bg-indigo-50/50 dark:border-indigo-500/20 dark:bg-indigo-500/10',
                      {
                        'text-green-500': event.eye === EyeSide.LEFT,
                        'text-indigo-500': event.eye === EyeSide.RIGHT,
                      },
                    )}
                  >
                    <EyeIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                      {t('calendar.eye', 'Occhio')}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-white">
                      {event.eye === EyeSide.RIGHT
                        ? t('calendar.wizard.rightEyeOD', 'Occhio Destro (OD)')
                        : t('calendar.wizard.leftEyeOS', 'Occhio Sinistro (OS)')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Treatment Info Section */}
            <div className="rounded-3xl border border-gray-200 bg-gray-50 p-5 shadow-sm dark:border-gray-800 dark:bg-white/5">
              <p className="mb-3 text-[10px] font-bold tracking-widest text-gray-600 uppercase dark:text-green-400">
                {t('calendar.treatmentType', 'Tipo Trattamento')}
              </p>
              <div className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-400 text-white shadow-md shadow-green-600/20">
                  <PillIcon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-lg font-black text-gray-900 dark:text-white">{event.treatmentTypeName || '-'}</p>
                  {event.drugName && (
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      <span className="opacity-60">{t('calendar.drug', 'Farmaco')}:</span> {event.drugName}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Schedule Next Section */}
            <div className="rounded-3xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900/20">
              <h4 className="mb-4 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                {t('calendar.scheduleNext', 'Programma Prossimo Appuntamento')}
              </h4>

              <div className="mb-6 flex flex-wrap gap-6">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400">
                    {t('calendar.weeks', 'Settimane')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAdjustDate(-1, 'weeks')}
                      disabled={isBeforeTreatment(new Date(nextDate.getTime() - 7 * 24 * 60 * 60 * 1000))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm font-bold text-gray-700 transition-all hover:bg-gray-100 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => handleAdjustDate(1, 'weeks')}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm font-bold text-gray-700 transition-all hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      +1
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400">{t('days', 'Giorni')}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAdjustDate(-1, 'days')}
                      disabled={isBeforeTreatment(new Date(nextDate.getTime() - 24 * 60 * 60 * 1000))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm font-bold text-gray-700 transition-all hover:bg-gray-100 disabled:opacity-30 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      -1
                    </button>
                    <button
                      onClick={() => handleAdjustDate(1, 'days')}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-sm font-bold text-gray-700 transition-all hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
                    >
                      +1
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-brand-50/50 dark:bg-brand-500/5 border-brand-100 dark:border-brand-900/30 mb-4 rounded-2xl border p-4">
                <p className="text-brand-600 dark:text-brand-400 mb-1 text-[10px] font-bold tracking-widest uppercase">
                  {t('calendar.selectedDate', 'Data selezionata')}
                </p>
                <p className="text-lg font-black text-gray-900 capitalize dark:text-white">
                  {nextDate.toLocaleDateString('it-IT', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </div>

              {warning && (
                <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/50 p-4 dark:border-amber-900/30 dark:bg-amber-900/10">
                  <WarningIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-500" />
                  <p className="text-sm font-bold text-amber-800 dark:text-amber-500">{warning}</p>
                </div>
              )}

              <button
                onClick={() => {
                  onScheduleNext?.(
                    nextDate,
                    event.eye,
                    event.typeId,
                    event.treatmentTypeName,
                    event.drugId,
                    event.drugName,
                  );
                  onClose();
                }}
                className="bg-brand-600 hover:bg-brand-700 shadow-brand-600/20 flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition-all active:scale-[0.98]"
              >
                <CheckCircleIcon className="h-5 w-5" />
                <span>{t('calendar.planAppointment', 'Pianifica Appuntamento')}</span>
              </button>
            </div>

            {/* Footer Actions */}
            <div className="mt-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to={`${ROUTES.PATIENTS}/${event.patientId}?tab=treatments`}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 transition-all hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <InfoIcon className="h-4 w-4" />
                  <span>{t('calendar.goToTreatments', 'Vai ai Trattamenti')}</span>
                </Link>
                <button
                  onClick={onClose}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-gray-100 bg-gray-50 py-3 text-sm font-bold text-gray-500 transition-all hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400"
                >
                  <CloseIcon className="h-4 w-4" />
                  <span>{t('common.close', 'Chiudi')}</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
};
