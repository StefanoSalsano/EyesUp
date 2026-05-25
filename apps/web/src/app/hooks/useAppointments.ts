import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { appointmentsApi } from '../api/appointments.api';
import { CreateAppointmentDto, UpdateAppointmentDto } from '@eyesup/contracts';
import { APPOINTMENTS_CALENDAR_QUERY_KEY } from './useCalendar';

export const PATIENT_APPOINTMENTS_QUERY_KEY = 'patient-appointments';

export const usePatientAppointments = (patientId?: number, from?: string) => {
  return useQuery({
    queryKey: [PATIENT_APPOINTMENTS_QUERY_KEY, patientId, from],
    queryFn: () => appointmentsApi.getAppointments({ patientId, from }),
    enabled: !!patientId,
  });
};

export const useCreateAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateAppointmentDto) => appointmentsApi.createAppointment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
};

export const useUpdateAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAppointmentDto }) =>
      appointmentsApi.updateAppointment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
};

export const useDeleteAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => appointmentsApi.deleteAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
};

export const useConvertAppointmentMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => appointmentsApi.convertAppointment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
};

export const useCreateBulkAppointmentsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (appointments: CreateAppointmentDto[]) =>
      appointmentsApi.createBulkAppointments(appointments),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [APPOINTMENTS_CALENDAR_QUERY_KEY] });
    },
  });
};
