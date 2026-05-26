import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { AppointmentResponseDto, CalendarTreatmentDto } from '@eyesup/contracts';
import { getMonthGrid, groupEventsForDay } from './calendar.utils';

interface CalendarYearViewProps {
  currentDate: Date;
  appointments: AppointmentResponseDto[];
  treatments: CalendarTreatmentDto[];
  onDayClick: (date: Date) => void;
}

export const CalendarYearView: React.FC<CalendarYearViewProps> = ({
  currentDate,
  appointments,
  treatments,
  onDayClick,
}) => {
  const { t } = useTranslation('common');
  const currentYear = currentDate.getFullYear();

  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => new Date(currentYear, i, 1));
  }, [currentYear]);

  const weekDaysShort = [
    t('calendar.days.monShort', 'L'),
    t('calendar.days.tueShort', 'M'),
    t('calendar.days.wedShort', 'M'),
    t('calendar.days.thuShort', 'G'),
    t('calendar.days.friShort', 'V'),
    t('calendar.days.satShort', 'S'),
    t('calendar.days.sunShort', 'D'),
  ];

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {months.map((monthDate, monthIndex) => {
        const monthGrid = getMonthGrid(currentYear, monthIndex);
        const monthName = monthDate.toLocaleDateString('it-IT', { month: 'long' });

        return (
          <div
            key={monthIndex}
            className="flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
          >
            {/* Nome Mese */}
            <h3 className="mb-3 text-center text-sm font-extrabold capitalize tracking-wide text-gray-800 dark:text-white/95">
              {monthName}
            </h3>

            {/* Header Giorni Settimana */}
            <div className="grid grid-cols-7 mb-2 text-center text-[10px] font-bold text-gray-400 dark:text-gray-500">
              {weekDaysShort.map((day, i) => (
                <div key={i}>{day}</div>
              ))}
            </div>

            {/* Griglia del mese */}
            <div className="grid grid-cols-7 gap-y-2 text-center">
              {monthGrid.flatMap((week) =>
                week.map((dayInfo, dayIndex) => {
                  const isCurrent = dayInfo.isCurrentMonth;
                  if (!isCurrent) {
                    return <div key={`${dayInfo.date.toISOString()}-${dayIndex}`} className="h-7 w-7" />;
                  }

                  const events = groupEventsForDay(dayInfo.date, appointments, treatments);

                  const countAppointments = (eye: EyeSide, slot: TimeSlot) => {
                    return events[eye].slots[slot].appointments.length;
                  };

                  const rightMorningCount = countAppointments(EyeSide.RIGHT, TimeSlot.MORNING);
                  const rightAfternoonCount = countAppointments(EyeSide.RIGHT, TimeSlot.AFTERNOON);
                  const rightTreatmentsCount = events[EyeSide.RIGHT].treatments.length;

                  const leftMorningCount = countAppointments(EyeSide.LEFT, TimeSlot.MORNING);
                  const leftAfternoonCount = countAppointments(EyeSide.LEFT, TimeSlot.AFTERNOON);
                  const leftTreatmentsCount = events[EyeSide.LEFT].treatments.length;

                  const hasRightApp = rightMorningCount > 0 || rightAfternoonCount > 0;
                  const hasLeftApp = leftMorningCount > 0 || leftAfternoonCount > 0;
                  const hasRightTrt = rightTreatmentsCount > 0;
                  const hasLeftTrt = leftTreatmentsCount > 0;

                  return (
                    <button
                      key={dayInfo.date.toISOString()}
                      onClick={() => onDayClick(dayInfo.date)}
                      className={`group relative mx-auto flex h-7 w-7 flex-col items-center justify-center rounded-full text-xs font-semibold transition-all hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/30 dark:hover:text-brand-400 ${
                        dayInfo.isToday
                          ? 'bg-brand-500 text-white hover:bg-brand-600 hover:text-white dark:bg-brand-600'
                          : 'text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <span>{dayInfo.date.getDate()}</span>
                      
                      {/* Indicatori Eventi (Pallini) */}
                      {(hasRightApp || hasLeftApp || hasRightTrt || hasLeftTrt) && !dayInfo.isToday && (
                        <div className="absolute bottom-[2px] left-0 right-0 flex space-x-0.5 justify-center items-center">
                          {hasRightApp && (
                            <span className="h-1 w-1 rounded-full bg-blue-500" title={t('calendar.rightEyeApp', 'App. OD')} />
                          )}
                          {hasLeftApp && (
                            <span className="h-1 w-1 rounded-full bg-green-500" title={t('calendar.leftEyeApp', 'App. OS')} />
                          )}
                          {hasRightTrt && (
                            <span className="h-1 w-1 rotate-45 bg-blue-500" title={t('calendar.rightEyeTrt', 'Trattamento OD')} />
                          )}
                          {hasLeftTrt && (
                            <span className="h-1 w-1 rotate-45 bg-green-500" title={t('calendar.leftEyeTrt', 'Trattamento OS')} />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
