import React, { useMemo, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { EyeSide } from '@eyesup/contracts';
import type { AppointmentResponseDto } from '@eyesup/contracts';
import { getMonthGrid, isSameDay, addMonths, formatDateStr } from './calendar.utils';
import { ChevronLeftIcon, ChevronRightIcon } from '../../../icons';
import type { PlannedAppointment } from './therapeuticPlanPdf';
import { DayAppointmentForm } from './DayAppointmentForm';

interface EyeCalendarProps {
  eye: EyeSide;
  currentMonth: Date;
  onMonthChange: (date: Date) => void;
  plannedAppointments: PlannedAppointment[];
  existingAppointments: AppointmentResponseDto[];
  patientId: number | null;
  /** Used by parent to externally open a specific day form (e.g., from list edit) */
  externalActiveDay?: string | null;
  onExternalDayHandled?: () => void;
  onAddAppointment: (appt: PlannedAppointment) => void;
  onEditAppointment: (appt: PlannedAppointment) => void;
  onRemoveAppointment: (localId: string) => void;
}

export const EyeCalendar: React.FC<EyeCalendarProps> = ({
  eye,
  currentMonth,
  onMonthChange,
  plannedAppointments,
  existingAppointments,
  patientId,
  externalActiveDay,
  onExternalDayHandled,
  onAddAppointment,
  onEditAppointment,
  onRemoveAppointment,
}) => {
  const { t, i18n } = useTranslation(['therapeuticPlan', 'common']);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeDayStr, setActiveDayStr] = useState<string | null>(null);
  const [editingAppt, setEditingAppt] = useState<PlannedAppointment | null>(null);

  // Handle externally requested day open (from list panel edit button)
  useEffect(() => {
    if (externalActiveDay) {
      const planned = plannedAppointments.filter(
        (a) => a.eye === eye && a.date === externalActiveDay,
      );
      setEditingAppt(planned.length === 1 ? planned[0] : null);
      setActiveDayStr(externalActiveDay);
      setModalOpen(true);
      onExternalDayHandled?.();
    }
  }, [externalActiveDay]); // eslint-disable-line react-hooks/exhaustive-deps

  const isOD = eye === EyeSide.RIGHT;
  const accentBg = isOD ? 'bg-blue-500' : 'bg-emerald-500';
  const accentBgLight = isOD ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-emerald-50 dark:bg-emerald-900/20';
  const accentBorder = isOD ? 'border-blue-200 dark:border-blue-800' : 'border-emerald-200 dark:border-emerald-800';
  const accentColor = isOD ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400';
  const accentRing = isOD ? 'ring-blue-400' : 'ring-emerald-400';

  const grid = useMemo(
    () => getMonthGrid(currentMonth.getFullYear(), currentMonth.getMonth()),
    [currentMonth],
  );

  const weekDays = useMemo(() => [
    t('common:calendar.days.mon'),
    t('common:calendar.days.tue'),
    t('common:calendar.days.wed'),
    t('common:calendar.days.thu'),
    t('common:calendar.days.fri'),
    t('common:calendar.days.sat'),
    t('common:calendar.days.sun'),
  ], [t]);

  const monthTitle = currentMonth.toLocaleDateString(i18n.language, {
    month: 'long',
    year: 'numeric',
  });

  // Count existing appointments per day (all patients) for the counter badge
  const existingCountByDay = useMemo(() => {
    const map: Record<string, number> = {};
    existingAppointments.forEach((a) => {
      map[a.date] = (map[a.date] || 0) + 1;
    });
    return map;
  }, [existingAppointments]);

  // Planned appointments for this eye indexed by date
  const plannedByDay = useMemo(() => {
    const map: Record<string, PlannedAppointment[]> = {};
    plannedAppointments
      .filter((a) => a.eye === eye)
      .forEach((a) => {
        if (!map[a.date]) map[a.date] = [];
        map[a.date].push(a);
      });
    return map;
  }, [plannedAppointments, eye]);

  const handleDayClick = (date: Date, isCurrentMonth: boolean) => {
    if (!patientId || !isCurrentMonth) return;
    const dateStr = formatDateStr(date);
    const existing = plannedByDay[dateStr] || [];

    // If exactly one appointment exists for this day/eye, default to edit mode
    setEditingAppt(existing.length === 1 ? existing[0] : null);
    setActiveDayStr(dateStr);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setActiveDayStr(null);
    setEditingAppt(null);
  };

  const handleFormAdd = (appt: PlannedAppointment) => {
    if (editingAppt) {
      onEditAppointment({ ...appt, localId: editingAppt.localId });
    } else {
      onAddAppointment(appt);
    }
    handleModalClose();
  };

  const today = new Date();

  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        {/* Eye Header */}
        <div className={`flex items-center justify-between border-b px-4 py-3 ${accentBgLight} ${accentBorder}`}>
          <div className="flex items-center gap-2">
            <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${accentBg} text-xs font-bold text-white shadow-sm`}>
              {isOD ? 'OD' : 'OS'}
            </div>
            <span className={`text-sm font-bold capitalize ${accentColor}`}>
              {isOD ? t('common:rightEye') : t('common:leftEye')}
            </span>
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${accentBg} text-white`}>
            {plannedAppointments.filter((a) => a.eye === eye).length} {t('eyeCalendar.appointments')}
          </span>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-2.5 dark:border-gray-800">
          <button
            onClick={() => onMonthChange(addMonths(currentMonth, -1))}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          >
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <span className="text-sm font-semibold capitalize text-gray-700 dark:text-gray-300">
            {monthTitle}
          </span>
          <button
            onClick={() => onMonthChange(addMonths(currentMonth, 1))}
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-gray-300"
          >
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Week days header */}
        <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50/50 dark:border-gray-800 dark:bg-gray-800/20">
          {weekDays.map((d) => (
            <div key={d} className="py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-gray-400">
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="flex-1">
          {grid.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7 border-b border-gray-100 last:border-b-0 dark:border-gray-800">
              {week.map((dayInfo, di) => {
                const dateStr = formatDateStr(dayInfo.date);
                const existingCount = existingCountByDay[dateStr] || 0;
                const planned = plannedByDay[dateStr] || [];
                const isActive = activeDayStr === dateStr && modalOpen;
                const isPast = dayInfo.date < today && !isSameDay(dayInfo.date, today);
                const isSelectable = dayInfo.isCurrentMonth && !isPast && !!patientId;

                return (
                  <div
                    key={di}
                    className={`relative border-r border-gray-100 last:border-r-0 dark:border-gray-800 ${
                      isActive ? `ring-2 ring-inset ${accentRing} z-10` : ''
                    }`}
                  >
                    <button
                      disabled={!isSelectable}
                      onClick={() => handleDayClick(dayInfo.date, dayInfo.isCurrentMonth)}
                      className={`flex w-full h-14 flex-col items-center justify-between py-1.5 transition-all ${
                        !dayInfo.isCurrentMonth
                          ? 'cursor-default opacity-20'
                          : isPast
                          ? 'cursor-default opacity-40'
                          : isSelectable
                          ? 'cursor-pointer hover:bg-gray-50 active:bg-gray-100 dark:hover:bg-gray-800/40'
                          : 'cursor-default'
                      }`}
                    >
                      {/* Day number */}
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium transition-colors ${
                          dayInfo.isToday
                            ? `${accentBg} text-white shadow-sm`
                            : planned.length > 0
                            ? `${accentBgLight} ${accentColor} font-bold`
                            : 'text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {dayInfo.date.getDate()}
                      </span>

                      {/* Info area (dots / counter) */}
                      <div className="flex flex-col items-center gap-0.5 h-5 justify-end">
                        {/* Planned appointment dots */}
                        {planned.length > 0 && (
                          <div className="flex items-center gap-0.5 mb-0.5">
                            {planned.slice(0, 3).map((_, i) => (
                              <span key={i} className={`h-1 w-1 rounded-full ${accentBg}`} />
                            ))}
                            {planned.length > 3 && (
                              <span className={`text-[8px] leading-none font-bold ${accentColor}`}>+</span>
                            )}
                          </div>
                        )}

                        {/* Existing appointments counter (all patients) */}
                        {existingCount > 0 && dayInfo.isCurrentMonth ? (
                          <span className="rounded bg-gray-100 px-1 text-[8px] leading-none font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                            {existingCount}
                          </span>
                        ) : null}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* No patient hint */}
        {!patientId && (
          <div className="flex items-center justify-center px-4 py-4 text-xs italic text-gray-400">
            {t('eyeCalendar.selectPatientFirst')}
          </div>
        )}
      </div>

      {/* Day appointment modal — rendered outside the grid to avoid overflow clipping */}
      {activeDayStr && patientId !== null && (
        <DayAppointmentForm
          isOpen={modalOpen}
          date={activeDayStr}
          eye={eye}
          patientId={patientId}
          existingForDay={plannedByDay[activeDayStr] || []}
          editingAppt={editingAppt}
          onAdd={handleFormAdd}
          onRemove={(localId) => {
            onRemoveAppointment(localId);
            handleModalClose();
          }}
          onClose={handleModalClose}
        />
      )}
    </>
  );
};
