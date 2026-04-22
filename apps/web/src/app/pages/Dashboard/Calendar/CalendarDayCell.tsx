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

  const countEvents = (eye: EyeSide, slot: TimeSlot) => {
    const slotEvents = events[eye][slot];
    return slotEvents.appointments.length + slotEvents.treatments.length;
  };

  const rightMorningCount = countEvents(EyeSide.RIGHT, TimeSlot.MORNING);
  const rightAfternoonCount = countEvents(EyeSide.RIGHT, TimeSlot.AFTERNOON);
  const leftMorningCount = countEvents(EyeSide.LEFT, TimeSlot.MORNING);
  const leftAfternoonCount = countEvents(EyeSide.LEFT, TimeSlot.AFTERNOON);

  const hasAnyEvents =
    rightMorningCount > 0 ||
    rightAfternoonCount > 0 ||
    leftMorningCount > 0 ||
    leftAfternoonCount > 0;

  return (
    <div
      onClick={() => onClick(date)}
      className={`min-h-[120px] cursor-pointer border-t border-r border-gray-200 bg-white p-2 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800/80 ${
        !isCurrentMonth ? 'opacity-50' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium ${
            isToday
              ? 'bg-brand-500 text-white'
              : 'text-gray-700 dark:text-gray-300'
          }`}
        >
          {dayNumber}
        </span>
      </div>

      {hasAnyEvents && (
        <div className="mt-2 grid grid-cols-2 gap-1 text-xs">
          {/* OCCHIO DESTRO (OD) */}
          <div className="flex flex-col space-y-1 rounded bg-blue-50/50 p-1 dark:bg-blue-900/20">
            <div className="text-center font-semibold text-blue-600 dark:text-blue-400">{t('OD')}</div>
            {(rightMorningCount > 0 || rightAfternoonCount > 0) && (
              <>
                {rightMorningCount > 0 && (
                  <div className="flex items-center justify-between rounded bg-white px-1 py-0.5 text-blue-700 shadow-sm dark:bg-gray-800 dark:text-blue-300">
                    <SunIcon className="h-3 w-3" />
                    <span className="font-medium">{rightMorningCount}</span>
                  </div>
                )}
                {rightAfternoonCount > 0 && (
                  <div className="flex items-center justify-between rounded bg-white px-1 py-0.5 text-blue-700 shadow-sm dark:bg-gray-800 dark:text-blue-300">
                    <MoonIcon className="h-3 w-3" />
                    <span className="font-medium">{rightAfternoonCount}</span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* OCCHIO SINISTRO (OS) */}
          <div className="flex flex-col space-y-1 rounded bg-green-50/50 p-1 dark:bg-green-900/20">
            <div className="text-center font-semibold text-green-600 dark:text-green-400">{t('OS')}</div>
            {(leftMorningCount > 0 || leftAfternoonCount > 0) && (
              <>
                {leftMorningCount > 0 && (
                  <div className="flex items-center justify-between rounded bg-white px-1 py-0.5 text-green-700 shadow-sm dark:bg-gray-800 dark:text-green-300">
                    <SunIcon className="h-3 w-3" />
                    <span className="font-medium">{leftMorningCount}</span>
                  </div>
                )}
                {leftAfternoonCount > 0 && (
                  <div className="flex items-center justify-between rounded bg-white px-1 py-0.5 text-green-700 shadow-sm dark:bg-gray-800 dark:text-green-300">
                    <MoonIcon className="h-3 w-3" />
                    <span className="font-medium">{leftAfternoonCount}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
