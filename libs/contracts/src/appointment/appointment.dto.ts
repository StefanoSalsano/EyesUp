import { EyeSide } from '../item/item.enum';
import { AppointmentStatus, TimeSlot } from './appointment.enum';

export interface AppointmentResponseDto {
  id: number;
  patientId: number;
  /** Denormalizzato per il calendario */
  patientName: string;
  /** Denormalizzato per il calendario */
  patientSurname: string;
  eye: EyeSide;
  /** ISO date string (YYYY-MM-DD) */
  date: string;
  timeSlot: TimeSlot;
  status: AppointmentStatus;
  treatmentId: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarTreatmentDto {
  id: number;
  patientId: number;
  patientName: string;
  patientSurname: string;
  eye: EyeSide;
  /** ISO date string */
  date: string;
  /** Calcolato dal server: date.hour < 13 → MORNING, else AFTERNOON */
  timeSlot: TimeSlot;
  treatmentTypeName: string | null;
  drugName: string | null;
}

export interface CalendarDataResponseDto {
  appointments: AppointmentResponseDto[];
  treatments: CalendarTreatmentDto[];
}

export interface CreateAppointmentDto {
  patientId: number;
  eye: EyeSide;
  date: string;
  timeSlot: TimeSlot;
  notes?: string;
}

export interface UpdateAppointmentDto {
  date?: string;
  timeSlot?: TimeSlot;
  notes?: string;
  status?: AppointmentStatus;
}
