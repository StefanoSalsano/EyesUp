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
  typeId: number | null;
  treatmentTypeName: string | null;
  drugId: number | null;
  drugName: string | null;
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
  typeId?: number;
  treatmentTypeName: string | null;
  drugId?: number;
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
  typeId?: number;
  drugId?: number;
  notes?: string;
}

export interface UpdateAppointmentDto {
  date?: string;
  timeSlot?: TimeSlot;
  typeId?: number;
  drugId?: number;
  notes?: string;
  status?: AppointmentStatus;
  treatmentId?: number;
}

export interface BulkAppointmentFailureDto {
  /** Indice (0-based) dell'elemento nella lista originale */
  index: number;
  /** Motivo del fallimento */
  reason: string;
}

export interface BulkCreateAppointmentsResponseDto {
  /** Appuntamenti creati con successo */
  created: AppointmentResponseDto[];
  /** Eventuali fallimenti con indice e motivo */
  failures: BulkAppointmentFailureDto[];
}
