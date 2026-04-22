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

  const morningTreatments = treatments.filter(t => t.timeSlot === TimeSlot.MORNING);
  const afternoonTreatments = treatments.filter(t => t.timeSlot === TimeSlot.AFTERNOON);

  const renderEventCard = (
    item: AppointmentResponseDto | CalendarTreatmentDto,
    type: 'appointment' | 'treatment'
  ) => {
    const isApp = type === 'appointment';
    const cardBorder = isApp ? 'border-gray-200 dark:border-gray-700' : 'border-brand-200 dark:border-brand-800';
    const cardBg = isApp ? 'bg-white dark:bg-gray-800' : 'bg-brand-50/50 dark:bg-brand-900/20';

    return (
      <div
        key={`${type}-${item.id}`}
        onClick={() => onEventClick(item, type)}
        className={`mb-2 cursor-pointer rounded-lg border p-3 text-sm shadow-sm transition-all hover:shadow-md ${cardBorder} ${cardBg}`}
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-gray-800 dark:text-gray-200">
            {item.patientName} {item.patientSurname}
          </span>
          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${isApp ? 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300' : 'bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-300'}`}>
            {isApp ? t('calendar.appShort', 'App') : t('calendar.trtShort', 'Tratt')}
          </span>
        </div>
        {!isApp && (item as CalendarTreatmentDto).treatmentTypeName && (
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {(item as CalendarTreatmentDto).treatmentTypeName}
          </div>
        )}
      </div>
    );
  };

  const renderSlot = (slot: TimeSlot, apps: AppointmentResponseDto[], trts: CalendarTreatmentDto[]) => {
    if (apps.length === 0 && trts.length === 0) return null;

    return (
      <div className="mb-4">
        <h4 className="mb-2 flex items-center space-x-2 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
          <span>{formatTimeSlot(slot, t)}</span>
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gray-200 text-[10px] text-gray-600 dark:bg-gray-700 dark:text-gray-300">
            {apps.length + trts.length}
          </span>
        </h4>
        <div className="space-y-2">
          {apps.map(a => renderEventCard(a, 'appointment'))}
          {trts.map(t => renderEventCard(t, 'treatment'))}
        </div>
      </div>
    );
  };

  return (
    <div className={`h-full rounded-lg border p-4 ${borderClass} ${bgClass}`}>
      <h3 className={`mb-4 flex items-center justify-center space-x-2 font-bold ${colorClass}`}>
        <span>{title}</span>
      </h3>

      {appointments.length === 0 && treatments.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-sm text-gray-400 dark:text-gray-500">
          {t('calendar.noEvents', 'Nessun evento')}
        </div>
      ) : (
        <>
          {renderSlot(TimeSlot.MORNING, morningAppointments, morningTreatments)}
          {renderSlot(TimeSlot.AFTERNOON, afternoonAppointments, afternoonTreatments)}
        </>
      )}
    </div>
  );
};
