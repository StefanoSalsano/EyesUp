import { EyeSide, TimeSlot } from '@eyesup/contracts';
import type { AppointmentResponseDto, CalendarTreatmentDto } from '@eyesup/contracts';
import type { TFunction } from 'i18next';

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export interface DayEvents {
  appointments: AppointmentResponseDto[];
}

export type GroupedEvents = Record<
  EyeSide,
  {
    slots: Record<TimeSlot, DayEvents>;
    treatments: CalendarTreatmentDto[];
  }
>;

// Helper to check if two dates are the same day
export const isSameDay = (d1: Date, d2: Date) => {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
};

// Helper to get local date as YYYY-MM-DD string without timezone shifts
export const formatDateStr = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Get the first day of the week (Monday)
export const getStartOfWeek = (date: Date): Date => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
  return new Date(d.setDate(diff));
};

// Generate an array of weeks (each week is an array of 7 CalendarDay) for a given month
export const getMonthGrid = (year: number, month: number): CalendarDay[][] => {
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  const startDate = getStartOfWeek(firstDayOfMonth);
  const endDate = new Date(lastDayOfMonth);

  // If the last day is not Sunday, extend to the next Sunday
  if (endDate.getDay() !== 0) {
    endDate.setDate(endDate.getDate() + (7 - endDate.getDay()));
  }

  const grid: CalendarDay[][] = [];
  let currentWeek: CalendarDay[] = [];
  let currentDate = new Date(startDate);

  const today = new Date();

  while (currentDate <= endDate) {
    currentWeek.push({
      date: new Date(currentDate),
      isCurrentMonth: currentDate.getMonth() === month,
      isToday: isSameDay(currentDate, today),
    });

    if (currentWeek.length === 7) {
      grid.push(currentWeek);
      currentWeek = [];
    }

    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Fallback if the grid didn't finish properly (shouldn't happen with the logic above)
  if (currentWeek.length > 0) {
    grid.push(currentWeek);
  }

  return grid;
};

// Get all days for a specific week given a starting date
export const getWeekGrid = (startDate: Date): CalendarDay[] => {
  const weekStart = getStartOfWeek(startDate);
  const week: CalendarDay[] = [];
  const today = new Date();

  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    week.push({
      date: d,
      isCurrentMonth: true, // For week view we don't dim days
      isToday: isSameDay(d, today),
    });
  }

  return week;
};

// Groups a flat list of events for a specific day by EyeSide and TimeSlot
export const groupEventsForDay = (
  date: Date,
  allAppointments: AppointmentResponseDto[],
  allTreatments: CalendarTreatmentDto[]
): GroupedEvents => {

  // Initialize empty structure
  const grouped: GroupedEvents = {
    [EyeSide.RIGHT]: {
      slots: {
        [TimeSlot.MORNING]: { appointments: [] },
        [TimeSlot.AFTERNOON]: { appointments: [] },
      },
      treatments: [],
    },
    [EyeSide.LEFT]: {
      slots: {
        [TimeSlot.MORNING]: { appointments: [] },
        [TimeSlot.AFTERNOON]: { appointments: [] },
      },
      treatments: [],
    },
    [EyeSide.NONE]: {
      slots: {
        [TimeSlot.MORNING]: { appointments: [] },
        [TimeSlot.AFTERNOON]: { appointments: [] },
      },
      treatments: [],
    },
    [EyeSide.BOTH]: {
      slots: {
        [TimeSlot.MORNING]: { appointments: [] },
        [TimeSlot.AFTERNOON]: { appointments: [] },
      },
      treatments: [],
    },
  };

  // Filter and group appointments
  allAppointments.forEach(app => {
    const appDate = new Date(app.date);
    if (isSameDay(appDate, date)) {
      grouped[app.eye].slots[app.timeSlot].appointments.push(app);
    }
  });

  // Filter and group treatments (treatments have their own zone now)
  allTreatments.forEach(trt => {
    const trtDate = new Date(trt.date);
    if (isSameDay(trtDate, date)) {
      grouped[trt.eye].treatments.push(trt);
    }
  });

  return grouped;
};

// Add/Subtract weeks
export const addWeeks = (date: Date, weeks: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + weeks * 7);
  return d;
};

// Add/Subtract months
export const addMonths = (date: Date, months: number): Date => {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
};

// Add/Subtract days
export const addDays = (date: Date, days: number): Date => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

export const formatTimeSlot = (timeSlot: TimeSlot, t: TFunction): string => {
  return timeSlot === TimeSlot.MORNING
    ? t('calendar.wizard.morning', 'Mattina')
    : t('calendar.wizard.afternoon', 'Pomeriggio');
};
