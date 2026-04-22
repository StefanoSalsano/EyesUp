import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppointmentStatus, EyeSide } from '@eyesup/contracts';
import type { AppointmentResponseDto, CalendarTreatmentDto } from '@eyesup/contracts';
import { Modal } from '@fe/app/components/ui/modal';
import Badge from '@fe/app/components/ui/badge/Badge';
import { ROUTES } from '@fe/app/router/routes';
import { UserIcon, EyeIcon, CalenderIcon, PencilIcon, TrashBinIcon, CheckCircleIcon, CloseIcon, InfoIcon } from '../../../icons';
import { formatTimeSlot } from './calendar.utils';

interface AppointmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: AppointmentResponseDto | CalendarTreatmentDto | null;
  type: 'appointment' | 'treatment' | null;
  onEdit?: (appointment: AppointmentResponseDto) => void;
  onConvert?: (appointment: AppointmentResponseDto) => void;
  onCancel?: (appointment: AppointmentResponseDto) => void;
  onDelete?: (appointment: AppointmentResponseDto) => void;
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  type,
  onEdit,
  onConvert,
  onCancel,
  onDelete,
}) => {
  const { t } = useTranslation('common');

  if (!event || !type) return null;

  const isApp = type === 'appointment';
  const app = isApp ? (event as AppointmentResponseDto) : null;
  const trt = !isApp ? (event as CalendarTreatmentDto) : null;

  const title = isApp ? t('calendar.appointmentDetails', 'Dettagli Appuntamento') : t('calendar.treatmentDetails', 'Dettagli Trattamento');

  // Format data
  const dateStr = new Date(event.date).toLocaleDateString('it-IT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="w-full max-w-lg p-6 sm:p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className={`flex h-10 w-10 items-center justify-center rounded-full ${isApp ? 'bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-400' : 'bg-green-100 text-green-600 dark:bg-green-900 dark:text-green-400'}`}>
          <CalenderIcon className="h-5 w-5" />
        </div>
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h3>
      </div>

      <div className="space-y-4 rounded-lg bg-gray-50 p-4 dark:bg-gray-800/50">
        {/* Paziente */}
        <div className="flex items-start space-x-3">
          <UserIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.patient', 'Paziente')}</p>
            <Link 
              to={`${ROUTES.PATIENTS}/${event.patientId}`}
              className="font-semibold text-brand-600 transition-colors hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
              onClick={onClose}
            >
              {event.patientName} {event.patientSurname}
            </Link>
          </div>
        </div>

        {/* Data e Ora */}
        <div className="flex items-start space-x-3">
          <CalenderIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.dateAndTime', 'Data e Orario')}</p>
            <p className="font-medium text-gray-900 capitalize dark:text-white">
              {dateStr}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {formatTimeSlot(event.timeSlot, t)}
            </p>
          </div>
        </div>

        {/* Occhio */}
        <div className="flex items-start space-x-3">
          <EyeIcon className="mt-0.5 h-5 w-5 text-gray-400" />
          <div>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.eye', 'Occhio')}</p>
            <p className="font-medium text-gray-900 dark:text-white">
              {event.eye === EyeSide.RIGHT 
                ? t('calendar.wizard.rightEyeOD', 'Occhio Destro (OD)') 
                : t('calendar.wizard.leftEyeOS', 'Occhio Sinistro (OS)')}
            </p>
          </div>
        </div>

        {/* Extra info base type */}
        {isApp && app && (
          <>
            <div className="flex items-start space-x-3">
              <InfoIcon className="mt-0.5 h-5 w-5 text-gray-400" />
              <div>
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.status', 'Stato')}</p>
                <div className="mt-1">
                  <Badge 
                    color={app.status === AppointmentStatus.SCHEDULED ? 'info' : app.status === AppointmentStatus.COMPLETED ? 'success' : 'error'}
                    variant="light"
                    size="sm"
                  >
                    {app.status}
                  </Badge>
                </div>
              </div>
            </div>
            {app.notes && (
              <div className="flex items-start space-x-3">
                <InfoIcon className="mt-0.5 h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.notes', 'Note')}</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {app.notes}
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {!isApp && trt && (
          <div className="flex items-start space-x-3">
            <InfoIcon className="mt-0.5 h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{t('calendar.treatmentType', 'Tipo Trattamento')}</p>
              <p className="font-medium text-gray-900 dark:text-white">
                {trt.treatmentTypeName || '-'}
              </p>
              {trt.drugName && (
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {t('calendar.drug', 'Farmaco')}: {trt.drugName}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {isApp && app && app.status === AppointmentStatus.SCHEDULED && (
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => onConvert?.(app)}
            className="flex flex-1 items-center justify-center space-x-2 rounded-lg bg-green-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-green-600"
          >
            <CheckCircleIcon className="h-5 w-5" />
            <span>{t('calendar.convertToTreatment', 'Converti in Trattamento')}</span>
          </button>

          <button
            onClick={() => onEdit?.(app)}
            className="flex items-center justify-center space-x-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            <PencilIcon className="h-5 w-5" />
            <span className="sr-only sm:not-sr-only sm:ml-2">{t('common.edit', 'Modifica')}</span>
          </button>

          <button
            onClick={() => onCancel?.(app)}
            className="flex items-center justify-center space-x-2 rounded-lg border border-yellow-300 bg-white px-4 py-2.5 text-sm font-medium text-yellow-600 transition-colors hover:bg-yellow-50 dark:border-yellow-700 dark:bg-gray-800 dark:text-yellow-500 dark:hover:bg-yellow-900/20"
          >
            <CloseIcon className="h-5 w-5" />
            <span className="sr-only sm:not-sr-only sm:ml-2">{t('common.cancel', 'Annulla')}</span>
          </button>

          <button
            onClick={() => onDelete?.(app)}
            className="flex items-center justify-center space-x-2 rounded-lg border border-red-300 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 dark:border-red-800 dark:bg-gray-800 dark:text-red-500 dark:hover:bg-red-900/20"
          >
            <TrashBinIcon className="h-5 w-5" />
          </button>
        </div>
      )}

      {!isApp && (
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Link
            to={`${ROUTES.PATIENTS}/${event.patientId}?tab=treatments`}
            onClick={onClose}
            className="flex items-center rounded-lg bg-brand-50 px-4 py-2 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:bg-brand-900/30"
          >
            {t('calendar.goToTreatments', 'Apri nei trattamenti')}
          </Link>
          <button
            onClick={onClose}
            className="rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            {t('common.close', 'Chiudi')}
          </button>
        </div>
      )}
    </Modal>
  );
};
