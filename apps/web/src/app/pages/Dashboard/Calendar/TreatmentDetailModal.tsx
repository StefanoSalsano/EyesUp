import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { CalendarTreatmentDto } from '@eyesup/contracts';
import { Modal } from '@fe/app/components/ui/modal';
import { ROUTES } from '@fe/app/router/routes';
import { UserIcon, EyeIcon, CalenderIcon, InfoIcon, WarningIcon } from '../../../icons';
import { usePatientAppointments } from '@fe/app/hooks/useAppointments';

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
    timeSlot?: TimeSlot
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

  console.log('sono un event', event);

  // Fetch future appointments for warnings
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const { data: futureAppointments } = usePatientAppointments(
    isOpen && event ? event.patientId : undefined,
    today.toISOString()
  );

  useEffect(() => {
    if (isOpen && event && event.date) {
      const initialNext = new Date(event.date);
      initialNext.setDate(initialNext.getDate() + 28); // Default +4 weeks
      setNextDate(initialNext);
    }
  }, [isOpen, event]);

  const isPast = (date: Date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() < today.getTime();
  };

  const handleAdjustDate = (amount: number, unit: 'days' | 'weeks') => {
    setNextDate((prev) => {
      const newDate = new Date(prev);
      if (unit === 'weeks') {
        newDate.setDate(newDate.getDate() + amount * 7);
      } else {
        newDate.setDate(newDate.getDate() + amount);
      }

      // Don't allow dates in the past
      if (isPast(newDate)) {
        return today;
      }
      return newDate;
    });
  };



  const warning = useMemo(() => {
    if (!futureAppointments || !event) return null;

    let warningMsg = null;

    // Controlla la differenza di giorni con tutti gli appuntamenti futuri
    for (const app of futureAppointments) {
      const appDate = new Date(app.date);
      appDate.setHours(0, 0, 0, 0);

      const nextDateZero = new Date(nextDate);
      nextDateZero.setHours(0, 0, 0, 0);

      const diffTime = Math.abs(appDate.getTime() - nextDateZero.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (app.eye === event.eye) {
        if (diffDays < 28) {
          warningMsg = t('calendar.warningSameEye', 'Attenzione: un appuntamento per lo stesso occhio ({{eye}}) è previsto a meno di 28 giorni di distanza ({{days}} giorni).', {
            eye: event.eye === EyeSide.RIGHT ? 'OD' : 'OS',
            days: diffDays
          });
          break; // Priorità al warning stesso occhio
        }
      } else {
        if (diffDays < 12) {
          warningMsg = t('calendar.warningOtherEye', 'Attenzione: un appuntamento per l\'altro occhio è previsto a meno di 12 giorni di distanza ({{days}} giorni).', {
            days: diffDays
          });
          // Non break, in caso ci sia un warning peggiore dopo, ma in generale basta uno
        }
      }
    }

    return warningMsg;
  }, [futureAppointments, nextDate, event, t]);

  if (!event) return null;

  const dateStr = new Date(event.date).toLocaleDateString('it-IT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const nextDateStr = nextDate.toLocaleDateString('it-IT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-full max-w-lg p-6 sm:p-8">
      <div className="mb-6 flex items-center space-x-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400">
          <CalenderIcon className="h-5 w-5" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
          {t('calendar.treatmentDetails', 'Dettagli Trattamento')}
        </h3>
      </div>

      <div className="space-y-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800/50">
        {/* Paziente */}
        <div className="flex items-start space-x-3">
          <UserIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('calendar.patient', 'Paziente')}
            </p>
            <Link
              to={`${ROUTES.PATIENTS}/${event.patientId}`}
              className="text-brand-600 hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300 font-semibold transition-colors"
              onClick={onClose}
            >
              {event.patientName} {event.patientSurname}
            </Link>
          </div>
        </div>

        {/* Data */}
        <div className="flex items-start space-x-3">
          <CalenderIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('calendar.date', 'Data')}
            </p>
            <p className="font-medium text-gray-900 capitalize dark:text-white">{dateStr}</p>
          </div>
        </div>

        {/* Occhio */}
        <div className="flex items-start space-x-3">
          <EyeIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('calendar.eye', 'Occhio')}
            </p>
            <p className="font-medium text-gray-900 dark:text-white">
              {event.eye === EyeSide.RIGHT
                ? t('calendar.wizard.rightEyeOD', 'Occhio Destro (OD)')
                : t('calendar.wizard.leftEyeOS', 'Occhio Sinistro (OS)')}
            </p>
          </div>
        </div>

        {/* Extra info treatment */}
        <div className="flex items-start space-x-3">
          <InfoIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {t('calendar.treatmentType', 'Tipo Trattamento')}
            </p>
            <p className="font-medium text-gray-900 dark:text-white">{event.treatmentTypeName || '-'}</p>
            {event.drugName && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {t('calendar.drug', 'Farmaco')}: {event.drugName}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-700">
        <h4 className="mb-4 text-sm font-bold text-gray-900 dark:text-white">
          {t('calendar.scheduleNext', 'Programma Prossimo Appuntamento')}
        </h4>

        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <span className="w-16 text-xs font-medium text-gray-500 dark:text-gray-400">
                {t('calendar.weeks', 'Settimane')}:
              </span>
              <button
                onClick={() => handleAdjustDate(-1, 'weeks')}
                disabled={isPast(new Date(nextDate.getTime() - 7 * 24 * 60 * 60 * 1000))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                -1
              </button>
              <button
                onClick={() => handleAdjustDate(1, 'weeks')}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                +1
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <span className="w-16 text-xs font-medium text-gray-500 dark:text-gray-400">
                {t('days', 'Giorni')}:
              </span>
              <button
                onClick={() => handleAdjustDate(-1, 'days')}
                disabled={isPast(new Date(nextDate.getTime() - 24 * 60 * 60 * 1000))}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                -1
              </button>
              <button
                onClick={() => handleAdjustDate(1, 'days')}
                className="flex h-8 w-8 items-center justify-center rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
              >
                +1
              </button>
            </div>
          </div>
        </div>

        <div className="bg-brand-50 dark:bg-brand-900/20 mb-4 rounded-md p-3">
          <p className="text-brand-600 dark:text-brand-400 text-xs">
            {t('calendar.selectedDate', 'Data selezionata')}
          </p>
          <p className="text-brand-900 dark:text-brand-100 font-medium capitalize">{nextDateStr}</p>
        </div>

        {warning && (
          <div className="mb-4 flex items-start space-x-2 rounded-md bg-yellow-50 p-3 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-500">
            <WarningIcon className="mt-0.5 h-4 w-4 shrink-0 text-yellow-600 dark:text-yellow-500" />
            <p className="text-sm font-medium">{warning}</p>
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
              event.timeSlot
            );
            onClose();
          }}
          className="bg-brand-600 hover:bg-brand-700 focus:ring-brand-500 w-full rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-none dark:focus:ring-offset-gray-900"
        >
          {t('calendar.planAppointment', 'Pianifica Appuntamento')}
        </button>
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t border-gray-200 pt-4 dark:border-gray-700">
        <Link
          to={`${ROUTES.PATIENTS}/${event.patientId}?tab=treatments`}
          onClick={onClose}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          {t('calendar.goToTreatments', 'Vai ai Trattamenti')}
        </Link>
        <button
          onClick={onClose}
          className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          {t('common.close', 'Chiudi')}
        </button>
      </div>
    </Modal>
  );
};
