import { useQuery } from '@tanstack/react-query';
import { appointmentsApi } from '../api/appointments.api';

export const APPOINTMENTS_CALENDAR_QUERY_KEY = 'appointments-calendar';

export const useCalendarQuery = (from: string, to: string) => {
  return useQuery({
    queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY, from, to],
    queryFn: () => appointmentsApi.getCalendarData(from, to),
    enabled: !!from && !!to,
  });
};
