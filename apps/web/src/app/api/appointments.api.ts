import { http } from './http/axios';
import {
  CalendarDataResponseDto,
  AppointmentResponseDto,
  CreateAppointmentDto,
  UpdateAppointmentDto,
  BulkCreateAppointmentsResponseDto,
} from '@eyesup/contracts';

const BASE_URL = '/appointments';

export const appointmentsApi = {
  getCalendarData: async (from: string, to: string): Promise<CalendarDataResponseDto> => {
    const response = await http.get<CalendarDataResponseDto>(`${BASE_URL}/calendar`, {
      params: { from, to },
    });
    return response.data;
  },

  getAppointments: async (params?: { patientId?: number; from?: string }): Promise<AppointmentResponseDto[]> => {
    const response = await http.get<AppointmentResponseDto[]>(BASE_URL, { params });
    return response.data;
  },

  getAppointment: async (id: number): Promise<AppointmentResponseDto> => {
    const response = await http.get<AppointmentResponseDto>(`${BASE_URL}/${id}`);
    return response.data;
  },

  createAppointment: async (data: CreateAppointmentDto): Promise<AppointmentResponseDto> => {
    const response = await http.post<AppointmentResponseDto>(BASE_URL, data);
    return response.data;
  },

  updateAppointment: async (
    id: number,
    data: UpdateAppointmentDto
  ): Promise<AppointmentResponseDto> => {
    const response = await http.patch<AppointmentResponseDto>(`${BASE_URL}/${id}`, data);
    return response.data;
  },

  deleteAppointment: async (id: number): Promise<void> => {
    await http.delete(`${BASE_URL}/${id}`);
  },

  convertAppointment: async (id: number): Promise<AppointmentResponseDto> => {
    const response = await http.post<AppointmentResponseDto>(`${BASE_URL}/${id}/convert`);
    return response.data;
  },

  createBulkAppointments: async (
    appointments: CreateAppointmentDto[],
  ): Promise<BulkCreateAppointmentsResponseDto> => {
    const response = await http.post<BulkCreateAppointmentsResponseDto>(`${BASE_URL}/bulk`, {
      appointments,
    });
    return response.data;
  },
};
