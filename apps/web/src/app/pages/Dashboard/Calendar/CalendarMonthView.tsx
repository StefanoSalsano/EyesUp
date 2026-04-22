import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { AppointmentResponseDto, CalendarTreatmentDto } from '@eyesup/contracts';
import { getMonthGrid, groupEventsForDay } from './calendar.utils';
import { CalendarDayCell } from './CalendarDayCell';

interface CalendarMonthViewProps {
  currentDate: Date;
  appointments: AppointmentResponseDto[];
  treatments: CalendarTreatmentDto[];
  onDayClick: (date: Date) => void;
}

export const CalendarMonthView: React.FC<CalendarMonthViewProps> = ({
  currentDate,
  appointments,
  treatments,
  onDayClick,
}) => {
  const { t } = useTranslation('common');

  const grid = useMemo(() => {
    return getMonthGrid(currentDate.getFullYear(), currentDate.getMonth());
  }, [currentDate]);

  const weekDays = [
    t('calendar.days.mon', 'Lun'),
    t('calendar.days.tue', 'Mar'),
    t('calendar.days.wed', 'Mer'),
    t('calendar.days.thu', 'Gio'),
    t('calendar.days.fri', 'Ven'),
    t('calendar.days.sat', 'Sab'),
    t('calendar.days.sun', 'Dom'),
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
      {/* Header giorni settimana */}
      <div className="grid grid-cols-7 border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-gray-800/50">
        {weekDays.map((day, i) => (
          <div
            key={i}
            className="border-r border-gray-200 py-3 text-center text-sm font-medium text-gray-500 last:border-r-0 dark:border-gray-800 dark:text-gray-400"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Griglia giorni */}
      <div className="flex flex-col">
        {grid.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7 border-b border-gray-200 last:border-b-0 dark:border-gray-800">
            {week.map((dayInfo, dayIndex) => {
              const events = groupEventsForDay(dayInfo.date, appointments, treatments);
              return (
                <div key={dayIndex} className="last:border-r-0">
                  <CalendarDayCell
                    date={dayInfo.date}
                    isCurrentMonth={dayInfo.isCurrentMonth}
                    isToday={dayInfo.isToday}
                    events={events}
                    onClick={onDayClick}
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
