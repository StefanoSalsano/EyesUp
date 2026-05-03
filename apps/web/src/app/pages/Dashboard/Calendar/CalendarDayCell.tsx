import { GroupedEvents } from './calendar.utils';
import { SunIcon, MoonIcon } from '../../../icons';
import { EyeSide, TimeSlot } from '@eyesup/contracts';
import { useTranslation } from 'react-i18next';

interface CalendarDayCellProps {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  events: GroupedEvents;
  onClick: (date: Date) => void;
}

export const CalendarDayCell: React.FC<CalendarDayCellProps> = ({
  date,
  isCurrentMonth,
  isToday,
  events,
  onClick,
}) => {
  const { t } = useTranslation('common');
  const dayNumber = date.getDate();

  const countAppointments = (eye: EyeSide, slot: TimeSlot) => {
    return events[eye].slots[slot].appointments.length;
  };

  const getTreatmentsCount = (eye: EyeSide) => {
    return events[eye].treatments.length;
  };

  const rightMorningCount = countAppointments(EyeSide.RIGHT, TimeSlot.MORNING);
  const rightAfternoonCount = countAppointments(EyeSide.RIGHT, TimeSlot.AFTERNOON);
  const rightTreatmentsCount = getTreatmentsCount(EyeSide.RIGHT);

  const leftMorningCount = countAppointments(EyeSide.LEFT, TimeSlot.MORNING);
  const leftAfternoonCount = countAppointments(EyeSide.LEFT, TimeSlot.AFTERNOON);
  const leftTreatmentsCount = getTreatmentsCount(EyeSide.LEFT);

  const hasAnyEvents =
    rightMorningCount > 0 ||
    rightAfternoonCount > 0 ||
    rightTreatmentsCount > 0 ||
    leftMorningCount > 0 ||
    leftAfternoonCount > 0 ||
    leftTreatmentsCount > 0;

  return (
    <div
      onClick={() => onClick(date)}
      className={`min-h-[120px] cursor-pointer border-t border-r border-gray-200 bg-white p-2 transition-all hover:bg-gray-50 hover:shadow-inner dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800/80 ${
        !isCurrentMonth ? 'opacity-40' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-colors ${
            isToday
              ? 'bg-brand-500 text-white shadow-sm'
              : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white'
          }`}
        >
          {dayNumber}
        </span>
      </div>

      {hasAnyEvents && (
        <div className="mt-2 grid grid-cols-2 gap-1.5 text-[10px]">
          {/* OCCHIO DESTRO (OD) */}
          <div className="flex flex-col space-y-1 rounded-lg bg-blue-50/50 p-1.5 dark:bg-blue-900/10">
            <div className="text-center text-[9px] font-black text-blue-600/70 dark:text-blue-400/70">{t('OD')}</div>
            
            {rightTreatmentsCount > 0 && (
              <div className="flex items-center justify-center rounded-md bg-brand-100/80 px-1 py-0.5 text-brand-700 shadow-sm ring-1 ring-brand-200/50 dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800/30">
                <svg className="mr-1 h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                <span className="font-bold">{rightTreatmentsCount}</span>
              </div>
            )}

            {(rightMorningCount > 0 || rightAfternoonCount > 0) && (
              <div className="flex flex-col space-y-1">
                {rightMorningCount > 0 && (
                  <div className="flex items-center justify-between rounded-md bg-white px-1 py-0.5 text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-gray-800 dark:text-blue-300 dark:ring-blue-900/30">
                    <SunIcon className="h-2.5 w-2.5" />
                    <span className="font-bold">{rightMorningCount}</span>
                  </div>
                )}
                {rightAfternoonCount > 0 && (
                  <div className="flex items-center justify-between rounded-md bg-white px-1 py-0.5 text-blue-700 shadow-sm ring-1 ring-blue-100 dark:bg-gray-800 dark:text-blue-300 dark:ring-blue-900/30">
                    <MoonIcon className="h-2.5 w-2.5" />
                    <span className="font-bold">{rightAfternoonCount}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* OCCHIO SINISTRO (OS) */}
          <div className="flex flex-col space-y-1 rounded-lg bg-green-50/50 p-1.5 dark:bg-green-900/10">
            <div className="text-center text-[9px] font-black text-green-600/70 dark:text-green-400/70">{t('OS')}</div>

            {leftTreatmentsCount > 0 && (
              <div className="flex items-center justify-center rounded-md bg-brand-100/80 px-1 py-0.5 text-brand-700 shadow-sm ring-1 ring-brand-200/50 dark:bg-brand-900/30 dark:text-brand-300 dark:ring-brand-800/30">
                <svg className="mr-1 h-2.5 w-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                <span className="font-bold">{leftTreatmentsCount}</span>
              </div>
            )}

            {(leftMorningCount > 0 || leftAfternoonCount > 0) && (
              <div className="flex flex-col space-y-1">
                {leftMorningCount > 0 && (
                  <div className="flex items-center justify-between rounded-md bg-white px-1 py-0.5 text-green-700 shadow-sm ring-1 ring-green-100 dark:bg-gray-800 dark:text-green-300 dark:ring-green-900/30">
                    <SunIcon className="h-2.5 w-2.5" />
                    <span className="font-bold">{leftMorningCount}</span>
                  </div>
                )}
                {leftAfternoonCount > 0 && (
                  <div className="flex items-center justify-between rounded-md bg-white px-1 py-0.5 text-green-700 shadow-sm ring-1 ring-green-100 dark:bg-gray-800 dark:text-green-300 dark:ring-green-900/30">
                    <MoonIcon className="h-2.5 w-2.5" />
                    <span className="font-bold">{leftAfternoonCount}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
