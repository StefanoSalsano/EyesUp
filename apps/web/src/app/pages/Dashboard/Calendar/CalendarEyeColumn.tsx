import React from 'react';
import { AppointmentResponseDto, CalendarTreatmentDto, EyeSide, TimeSlot } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';
import { formatTimeSlot } from './calendar.utils';

interface CalendarEyeColumnProps {
  eye: EyeSide;
  appointments: AppointmentResponseDto[];
  treatments: CalendarTreatmentDto[];
  onEventClick: (event: AppointmentResponseDto | CalendarTreatmentDto, type: 'appointment' | 'treatment') => void;
}

export const CalendarEyeColumn: React.FC<CalendarEyeColumnProps> = ({
  eye,
  appointments,
  treatments,
  onEventClick,
}) => {
  const { t } = useTranslation('common');

  const title = eye === EyeSide.RIGHT 
    ? t('calendar.wizard.rightEyeOD', 'Occhio Destro (OD)') 
    : t('calendar.wizard.leftEyeOS', 'Occhio Sinistro (OS)');
  const colorClass = eye === EyeSide.RIGHT ? 'text-blue-600 dark:text-blue-400' : 'text-green-600 dark:text-green-400';
  const borderClass = eye === EyeSide.RIGHT ? 'border-blue-200 dark:border-blue-800' : 'border-green-200 dark:border-green-800';
  const bgClass = eye === EyeSide.RIGHT ? 'bg-blue-50/30 dark:bg-blue-900/10' : 'bg-green-50/30 dark:bg-green-900/10';

  const morningAppointments = appointments.filter(a => a.timeSlot === TimeSlot.MORNING);
  const afternoonAppointments = appointments.filter(a => a.timeSlot === TimeSlot.AFTERNOON);

  const renderEventCard = (
    item: AppointmentResponseDto | CalendarTreatmentDto,
    type: 'appointment' | 'treatment'
  ) => {
    const isApp = type === 'appointment';
    const cardBorder = isApp ? 'border-gray-200 dark:border-gray-700' : 'border-brand-300 dark:border-brand-700';
    const cardBg = isApp ? 'bg-white dark:bg-gray-800' : 'bg-brand-50/80 dark:bg-brand-900/40';

    return (
      <div
        key={`${type}-${item.id}`}
        onClick={() => onEventClick(item, type)}
        className={`mb-2 cursor-pointer rounded-lg border p-3 text-sm shadow-sm transition-all hover:shadow-md hover:scale-[1.02] ${cardBorder} ${cardBg}`}
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            {item.patientName} {item.patientSurname}
          </span>
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${isApp ? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300'}`}>
            {isApp ? t('calendar.appShort', 'App') : t('calendar.trtShort', 'Tratt')}
          </span>
        </div>
        {!isApp && (item as CalendarTreatmentDto).treatmentTypeName && (
          <div className="mt-1 text-xs font-medium text-brand-600 dark:text-brand-400">
            {(item as CalendarTreatmentDto).treatmentTypeName}
          </div>
        )}
      </div>
    );
  };

  const renderSlot = (slot: TimeSlot, apps: AppointmentResponseDto[]) => {
    if (apps.length === 0) return null;

    return (
      <div className="mb-4">
        <h4 className="mb-2 flex items-center space-x-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest dark:text-gray-500">
          <span>{formatTimeSlot(slot, t)}</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-100 text-[9px] text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            {apps.length}
          </span>
        </h4>
        <div className="space-y-2">
          {apps.map(a => renderEventCard(a, 'appointment'))}
        </div>
      </div>
    );
  };

  const renderTreatmentsZone = (trts: CalendarTreatmentDto[]) => {
    if (trts.length === 0) return null;

    return (
      <div className="mb-6 rounded-xl bg-brand-50/30 p-3 ring-1 ring-brand-100 dark:bg-brand-900/10 dark:ring-brand-900/30">
        <h4 className="mb-3 flex items-center space-x-2 text-[10px] font-bold text-brand-600 uppercase tracking-widest dark:text-brand-400">
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
          <span>{t('calendar.treatments', 'Trattamenti')}</span>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-brand-100 text-[9px] text-brand-700 dark:bg-brand-900 dark:text-brand-300">
            {trts.length}
          </span>
        </h4>
        <div className="space-y-2">
          {trts.map(trt => renderEventCard(trt, 'treatment'))}
        </div>
      </div>
    );
  };

  return (
    <div className={`h-full rounded-2xl border p-4 shadow-sm transition-colors ${borderClass} ${bgClass}`}>
      <h3 className={`mb-5 flex items-center justify-center space-x-2 text-sm font-extrabold uppercase tracking-tight ${colorClass}`}>
        <span>{title}</span>
      </h3>

      {appointments.length === 0 && treatments.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-xs font-medium italic text-gray-400 dark:text-gray-500">
          {t('calendar.noEvents', 'Nessun evento')}
        </div>
      ) : (
        <div className="flex flex-col">
          {renderTreatmentsZone(treatments)}
          <div className="space-y-1">
            {renderSlot(TimeSlot.MORNING, morningAppointments)}
            {renderSlot(TimeSlot.AFTERNOON, afternoonAppointments)}
          </div>
        </div>
      )}
    </div>
  );
};
