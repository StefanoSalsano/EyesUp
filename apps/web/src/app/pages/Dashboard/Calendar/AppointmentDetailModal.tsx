import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppointmentStatus, EyeSide } from '@eyesup/contracts';
import type { AppointmentResponseDto } from '@eyesup/contracts';
import { Modal } from '@fe/app/components/ui/modal';
import Badge from '../../../components/ui/badge/Badge';
import { ROUTES } from '@fe/app/router/routes';
import { UserIcon, EyeIcon, CalenderIcon, PencilIcon, TrashBinIcon, CheckCircleIcon, InfoIcon, PillIcon } from '../../../icons/index';
import { formatTimeSlot } from './calendar.utils';
import { SpinnerOne } from '@fe/app/components/ui/spinner/SpinnerOne';

interface AppointmentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: AppointmentResponseDto | null;
  onEdit?: (appointment: AppointmentResponseDto) => void;
  onRegisterTreatment?: (appointment: AppointmentResponseDto) => void;
  onCancel?: (appointment: AppointmentResponseDto) => void;
  onDelete?: (appointment: AppointmentResponseDto) => void;
}

export const AppointmentDetailModal: React.FC<AppointmentDetailModalProps> = ({
  isOpen,
  onClose,
  event,
  onEdit,
  onRegisterTreatment,
  onDelete,
}) => {
  const { t } = useTranslation('common');
  const [isDeleteModalOpen, setIsDeleteModalOpen] = React.useState(false);

  const handleDeleteConfirm = () => {
    if (event) {
      onDelete?.(event);
      setIsDeleteModalOpen(false);
    }
  };

  return (
    <>
      <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="w-full max-w-xl overflow-hidden rounded-4xl p-0"
    >
      {!event ? (
        <div className="flex h-64 items-center justify-center bg-white dark:bg-gray-900">
          <SpinnerOne size={40} />
        </div>
      ) : (
        <>
          {/* Header with Background Accent */}
          <div className="bg-brand-50/50 dark:bg-brand-500/5 relative p-8 pb-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-5">
                {/* Date Badge */}
                <div className="bg-brand-500 flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-4 border-white shadow-xl dark:border-gray-800">
                  <span className="text-[10px] font-black leading-none text-white/80 uppercase">
                    {new Date(event.date).toLocaleString('it-IT', { month: 'short' })}
                  </span>
                  <span className="mt-1 text-2xl font-black leading-none text-white">
                    {new Date(event.date).getDate()}
                  </span>
                </div>
                <div>
                  <h3 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white">
                    {t('calendar.appointmentDetails', 'Dettagli Appuntamento')}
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
                    <Link
                      to={`${ROUTES.PATIENTS}/${event.patientId}`}
                      className="group flex items-center gap-1.5"
                    >
                      <span className="text-lg font-bold text-gray-900 transition-colors group-hover:text-brand-600 dark:text-white dark:group-hover:text-brand-400">
                        {event.patientName} {event.patientSurname}
                      </span>
                      <svg
                        className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Time & Status */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-100/50 bg-teal-50/50 text-teal-600 dark:border-teal-500/20 dark:bg-teal-500/10">
                    <CalenderIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                      {t('calendar.wizard.timeSlot', 'Fascia Oraria')}
                    </p>
                    <p className="font-bold text-gray-900 dark:text-white">
                      {formatTimeSlot(event.timeSlot, t)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-100/50 bg-indigo-50/50 text-indigo-500 dark:border-indigo-500/20 dark:bg-indigo-500/10">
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

              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-100/50 bg-amber-50/50 text-amber-600 dark:border-amber-500/20 dark:bg-amber-500/10">
                    <InfoIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                      {t('calendar.status', 'Stato')}
                    </p>
                    <div className="mt-0.5">
                      <Badge
                        color={
                          event.status === AppointmentStatus.SCHEDULED
                            ? 'info'
                            : event.status === AppointmentStatus.COMPLETED
                              ? 'success'
                              : 'error'
                        }
                        variant="light"
                        size="sm"
                        className="font-bold"
                      >
                        {t(`calendar.statuses.${event.status}`, event.status)}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Planned Treatment Section */}
            {event.treatmentTypeName && (
              <div className="border-brand-200/60 bg-brand-50/30 dark:border-brand-900/40 dark:bg-brand-500/5 rounded-3xl border p-5 shadow-sm">
                <p className="text-brand-600 dark:text-brand-400 mb-3 text-[10px] font-bold tracking-widest uppercase">
                  {t('calendar.plannedTreatment', 'Trattamento Pianificato')}
                </p>
                <div className="flex items-start gap-4">
                  <div className="bg-brand-500 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md shadow-brand-500/20">
                    <PillIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-black text-gray-900 dark:text-white">
                      {event.treatmentTypeName}
                    </p>
                    {event.drugName && (
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                        <span className="opacity-60">{t('calendar.drug', 'Farmaco')}:</span>{' '}
                        {event.drugName}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            {event.notes && (
              <div className="rounded-3xl border border-gray-100 bg-white p-5 dark:border-gray-800 dark:bg-gray-900/20">
                <p className="mb-2 text-[10px] font-bold tracking-widest text-gray-400 uppercase">
                  {t('calendar.notes', 'Note')}
                </p>
                <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                  {event.notes}
                </p>
              </div>
            )}

            {/* Actions */}
            <div className="mt-8 flex flex-col gap-3">
              {event.status === AppointmentStatus.SCHEDULED && (
                <>
                  <button
                    onClick={() => onRegisterTreatment?.(event)}
                    className="bg-brand-600 hover:bg-brand-700 shadow-brand-600/20 flex w-full items-center justify-center gap-3 rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition-all active:scale-[0.98]"
                  >
                    <CheckCircleIcon className="h-5 w-5" />
                    <span>{t('calendar.registerTreatment', 'Registra Trattamento')}</span>
                  </button>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => onEdit?.(event)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 transition-all hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      title={t('common.edit', 'Modifica')}
                    >
                      <PencilIcon className="h-4 w-4" />
                      <span className="hidden sm:inline">{t('common.edit', 'Modifica')}</span>
                    </button>

                    <button
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="flex items-center justify-center rounded-2xl border border-red-100 bg-red-50/50 py-3 text-red-500 transition-all hover:bg-red-100/50 dark:border-red-900/30 dark:bg-red-900/10 dark:text-red-400"
                      title={t('common.delete', 'Elimina')}
                    >
                      <TrashBinIcon className="h-5 w-5" />
                    </button>
                  </div>
                </>
              )}

              <button
                onClick={onClose}
                className="mt-2 w-full rounded-2xl py-3 text-sm font-bold text-gray-400 transition-all hover:text-gray-600 dark:hover:text-gray-200"
              >
                {t('common.close', 'Chiudi')}
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>

      {/* Confirmation Modal */}
      <Modal showCloseButton={false} isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} className="m-4 max-w-[500px]">
        <div className="p-10">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/10">
            <TrashBinIcon className="h-8 w-8 text-red-500" />
          </div>
          <h3 className="mb-2 text-center text-2xl font-black text-gray-900 dark:text-white">
            {t('calendar.deleteConfirmTitle', 'Elimina Appuntamento')}
          </h3>
          <p className="mb-8 text-center text-sm leading-relaxed text-gray-500 dark:text-gray-400">
            {t('calendar.deleteConfirmText', 'Sei sicuro di voler eliminare questo appuntamento? Questa azione non può essere annullata.')}
          </p>
          <div className="flex gap-4">
            <button
              className="w-full rounded-2xl border border-gray-200 py-4 text-sm font-bold text-gray-500 transition-all hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              onClick={() => setIsDeleteModalOpen(false)}
            >
              {t('common.no', 'No')}
            </button>
            <button
              className="w-full rounded-2xl bg-red-600 py-4 text-sm font-bold text-white shadow-lg shadow-red-500/20 transition-all hover:bg-red-700"
              onClick={handleDeleteConfirm}
            >
              {t('common.yes', 'Sì, elimina')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
