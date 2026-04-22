import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { AppointmentResponseDto, CalendarTreatmentDto } from '@eyesup/contracts';
import { getWeekGrid, groupEventsForDay } from './calendar.utils';
import { CalendarEyeColumn } from './CalendarEyeColumn';

interface CalendarWeekViewProps {
  currentDate: Date;
  appointments: AppointmentResponseDto[];
  treatments: CalendarTreatmentDto[];
  onEventClick: (event: AppointmentResponseDto | CalendarTreatmentDto, type: 'appointment' | 'treatment') => void;
}

export const CalendarWeekView: React.FC<CalendarWeekViewProps> = ({
  currentDate,
  appointments,
  treatments,
  onEventClick,
}) => {
  const { t } = useTranslation('common');

  const weekGrid = useMemo(() => {
    return getWeekGrid(currentDate);
  }, [currentDate]);

  const weekDaysShort = [
    t('calendar.days.mon', 'Lun'),
    t('calendar.days.tue', 'Mar'),
    t('calendar.days.wed', 'Mer'),
    t('calendar.days.thu', 'Gio'),
    t('calendar.days.fri', 'Ven'),
    t('calendar.days.sat', 'Sab'),
    t('calendar.days.sun', 'Dom'),
  ];

  return (
    <div className="flex flex-col space-y-4">
      {weekGrid.map((dayInfo, index) => {
        const events = groupEventsForDay(dayInfo.date, appointments, treatments);
        const dayName = weekDaysShort[index];
        const dayNumber = dayInfo.date.getDate();
        const monthName = dayInfo.date.toLocaleDateString('it-IT', { month: 'short' });

        return (
          <div
            key={index}
            className={`flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm sm:flex-row dark:bg-gray-900 ${
              dayInfo.isToday ? 'border-brand-500 dark:border-brand-500' : 'border-gray-200 dark:border-gray-800'
            }`}
          >
            {/* Giorno Header (Left side on desktop) */}
            <div className={`flex items-center justify-between border-b p-4 sm:w-48 sm:flex-col sm:items-start sm:justify-start sm:border-b-0 sm:border-r ${
              dayInfo.isToday ? 'bg-brand-50 dark:bg-brand-900/10' : 'bg-gray-50 dark:bg-gray-800/50'
            } border-gray-200 dark:border-gray-800`}>
              <div className="flex items-baseline space-x-2 sm:flex-col sm:space-x-0 sm:space-y-1">
                <span className="text-sm font-medium uppercase text-gray-500 dark:text-gray-400">
                  {dayName}
                </span>
                <span className={`text-2xl font-bold ${dayInfo.isToday ? 'text-brand-600 dark:text-brand-400' : 'text-gray-900 dark:text-white'}`}>
                  {dayNumber}
                </span>
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {monthName}
                </span>
              </div>
              {dayInfo.isToday && (
                <span className="mt-2 rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-700 dark:bg-brand-900 dark:text-brand-300">
                  {t('calendar.today', 'Oggi')}
                </span>
              )}
            </div>

            {/* Colonne Occhi */}
            <div className="flex flex-1 flex-col p-4 sm:flex-row sm:space-x-4 sm:space-y-0 space-y-4">
              <div className="flex-1">
                <CalendarEyeColumn
                  eye={EyeSide.RIGHT}
                  appointments={events[EyeSide.RIGHT][TimeSlot.MORNING].appointments.concat(events[EyeSide.RIGHT][TimeSlot.AFTERNOON].appointments)}
                  treatments={events[EyeSide.RIGHT][TimeSlot.MORNING].treatments.concat(events[EyeSide.RIGHT][TimeSlot.AFTERNOON].treatments)}
                  onEventClick={onEventClick}
                />
              </div>
              <div className="flex-1">
                <CalendarEyeColumn
                  eye={EyeSide.LEFT}
                  appointments={events[EyeSide.LEFT][TimeSlot.MORNING].appointments.concat(events[EyeSide.LEFT][TimeSlot.AFTERNOON].appointments)}
                  treatments={events[EyeSide.LEFT][TimeSlot.MORNING].treatments.concat(events[EyeSide.LEFT][TimeSlot.AFTERNOON].treatments)}
                  onEventClick={onEventClick}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
