import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import {
  EyeSide,
  AppointmentResponseDto,
  CalendarDataResponseDto,
  CalendarTreatmentDto,
  AppointmentStatus,
  TimeSlot,
  BulkCreateAppointmentsResponseDto,
} from '@eyesup/contracts';
import { Appointment, Patient, Treatment, TreatmentType, Drug } from '@prisma/client';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';

type AppointmentWithRelations = Appointment & { patient: Patient; treatmentType: TreatmentType | null; drug: Drug | null };

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly db: PrismaService,
  ) {}

  // ─── Calendario ─────────────────────────────────────────────────────────────

  /**
   * Restituisce appuntamenti + trattamenti per un range di date.
   * Usato dall'endpoint GET /appointments/calendar?from=&to=
   */
  async getCalendarData(from: string, to: string): Promise<CalendarDataResponseDto> {
    const fromDate = new Date(from);
    const toDate = new Date(to);

    // Fine del giorno "to" (incluso)
    toDate.setHours(23, 59, 59, 999);

    const [appointments, treatments] = await Promise.all([
      this.db.prisma.appointment.findMany({
        where: {
          date: { gte: fromDate, lte: toDate },
          status: { not: AppointmentStatus.CANCELLED },
        },
        include: { patient: true, treatmentType: true, drug: true },
        orderBy: [{ date: 'asc' }, { timeSlot: 'asc' }],
      }),
      this.db.prisma.treatment.findMany({
        where: {
          date: { gte: fromDate, lte: toDate },
        },
        include: {
          patient: true,
          treatmentType: true,
          drug: true,
        },
        orderBy: { date: 'asc' },
      }),
    ]);

    return {
      appointments: appointments.map((a) => this.mapToDto(a as AppointmentWithRelations)),
      treatments: treatments.map((t) => this.mapTreatmentToCalendarDto(t as Treatment & { patient: Patient; treatmentType: TreatmentType | null; drug: Drug | null })),
    };
  }

  // ─── CRUD ────────────────────────────────────────────────────────────────────

  async findAll(query: { patientId?: number; from?: string }): Promise<AppointmentResponseDto[]> {
    const fromDate = query.from ? new Date(query.from) : undefined;
    if (fromDate) fromDate.setHours(0, 0, 0, 0);

    const appointments = await this.db.prisma.appointment.findMany({
      where: {
        patientId: query.patientId,
        date: fromDate ? { gte: fromDate } : undefined,
        status: { not: AppointmentStatus.CANCELLED },
      },
      include: { patient: true, treatmentType: true, drug: true },
      orderBy: [{ date: 'asc' }, { timeSlot: 'asc' }],
    });

    return appointments.map((a) => this.mapToDto(a as AppointmentWithRelations));
  }

  async findOne(id: number): Promise<AppointmentResponseDto> {
    const appointment = await this.db.prisma.appointment.findUnique({
      where: { id },
      include: { patient: true, treatmentType: true, drug: true },
    });
    if (!appointment) throw new NotFoundException(`Appointment ${id} not found`);
    return this.mapToDto(appointment as AppointmentWithRelations);
  }

  async create(dto: CreateAppointmentDto): Promise<AppointmentResponseDto> {
    const patient = await this.db.prisma.patient.findUnique({ where: { id: dto.patientId } });
    if (!patient) throw new NotFoundException(`Patient ${dto.patientId} not found`);

    const appointment = await this.db.prisma.appointment.create({
      data: {
        patientId: dto.patientId,
        eye: dto.eye,
        date: new Date(dto.date),
        timeSlot: dto.timeSlot as unknown as TimeSlot,
        notes: dto.notes ?? null,
        typeId: dto.typeId ?? null,
        drugId: dto.drugId ?? null,
        status: AppointmentStatus.SCHEDULED as unknown as AppointmentStatus,
      },
      include: { patient: true, treatmentType: true, drug: true },
    });

    return this.mapToDto(appointment as AppointmentWithRelations);
  }

  /**
   * Crea più appuntamenti in un unico batch.
   * Ogni appuntamento viene processato indipendentemente:
   * i fallimenti non bloccano il resto.
   */
  async createBulk(dtos: CreateAppointmentDto[]): Promise<BulkCreateAppointmentsResponseDto> {
    const created: AppointmentResponseDto[] = [];
    const failures: { index: number; reason: string }[] = [];

    await Promise.all(
      dtos.map(async (dto, index) => {
        try {
          const appointment = await this.create(dto);
          created.push(appointment);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Errore sconosciuto';
          failures.push({ index, reason: message });
        }
      }),
    );

    // Ordina per data / timeSlot per coerenza con findAll
    created.sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date);
      if (dateCmp !== 0) return dateCmp;
      return a.timeSlot.localeCompare(b.timeSlot);
    });

    return { created, failures };
  }

  async update(id: number, dto: UpdateAppointmentDto): Promise<AppointmentResponseDto> {
    const existing = await this.db.prisma.appointment.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Appointment ${id} not found`);

    if (existing.status === AppointmentStatus.COMPLETED && dto.status !== AppointmentStatus.COMPLETED) {
      throw new BadRequestException('Cannot modify a completed appointment');
    }

    const updated = await this.db.prisma.appointment.update({
      where: { id },
      data: {
        ...(dto.eye !== undefined && { eye: dto.eye as unknown as EyeSide }),
        ...(dto.date !== undefined && { date: new Date(dto.date) }),
        ...(dto.timeSlot !== undefined && { timeSlot: dto.timeSlot as unknown as TimeSlot }),
        ...(dto.status !== undefined && { status: dto.status as unknown as AppointmentStatus }),
        ...(dto.typeId !== undefined && { typeId: dto.typeId }),
        ...(dto.drugId !== undefined && { drugId: dto.drugId }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.treatmentId !== undefined && { treatmentId: dto.treatmentId }),
      },
      include: { patient: true, treatmentType: true, drug: true },
    });
    return this.mapToDto(updated as AppointmentWithRelations);
  }

  async remove(id: number): Promise<AppointmentResponseDto> {
    const appointment = await this.db.prisma.appointment.findUnique({
      where: { id },
      include: { patient: true, treatmentType: true, drug: true },
    });
    if (!appointment) throw new NotFoundException(`Appointment ${id} not found`);

    const deleted = await this.db.prisma.appointment.delete({ where: { id } });

    return this.mapToDto({ ...deleted, patient: appointment.patient, treatmentType: appointment.treatmentType, drug: appointment.drug } as AppointmentWithRelations);
  }

  /**
   * Converte un appuntamento SCHEDULED in un Treatment.
   * 1. Verifica che lo stato sia SCHEDULED
   * 2. Crea un Treatment minimo con patientId, eye, date
   * 3. Aggiorna l'Appointment: status=COMPLETED, treatmentId=new treatment id
   * 4. Ritorna l'Appointment aggiornato
   */
  async convert(id: number): Promise<AppointmentResponseDto> {
    const appointment = await this.db.prisma.appointment.findUnique({
      where: { id },
      include: { patient: true, treatmentType: true, drug: true },
    });
    if (!appointment) throw new NotFoundException(`Appointment ${id} not found`);

    if (appointment.status !== (AppointmentStatus.SCHEDULED as unknown)) {
      throw new ConflictException('Only SCHEDULED appointments can be converted');
    }

    if (appointment.treatmentId) {
      throw new ConflictException('Appointment already linked to a treatment');
    }

    // Crea il Treatment con dati minimi — l'utente lo completa dal tab trattamenti
    const treatment = await this.db.prisma.treatment.create({
      data: {
        patientId: appointment.patientId,
        eye: appointment.eye,
        date: appointment.date,
      },
    });

    // Aggiorna l'Appointment
    const updated = await this.db.prisma.appointment.update({
      where: { id },
      data: {
        status: AppointmentStatus.COMPLETED as unknown as AppointmentStatus,
        treatmentId: treatment.id,
      },
      include: { patient: true, treatmentType: true, drug: true },
    });
    return this.mapToDto(updated as AppointmentWithRelations);
  }

  // ─── Mapping ─────────────────────────────────────────────────────────────────

  private mapToDto(appointment: AppointmentWithRelations): AppointmentResponseDto {
    return {
      id: appointment.id,
      patientId: appointment.patientId,
      patientName: appointment.patient.name,
      patientSurname: appointment.patient.surname,
      eye: appointment.eye as unknown as EyeSide,
      date: appointment.date.toISOString().split('T')[0],
      timeSlot: appointment.timeSlot as unknown as TimeSlot,
      status: appointment.status as unknown as AppointmentStatus,
      treatmentId: appointment.treatmentId ?? null,
      typeId: appointment.typeId ?? null,
      treatmentTypeName: appointment.treatmentType?.name ?? null,
      drugId: appointment.drugId ?? null,
      drugName: appointment.drug?.name ?? null,
      notes: appointment.notes ?? null,
      createdAt: appointment.createdAt.toISOString(),
      updatedAt: appointment.updatedAt.toISOString(),
    };
  }

  private mapTreatmentToCalendarDto(
    t: Treatment & { patient: Patient; treatmentType: TreatmentType | null; drug: Drug | null },
  ): CalendarTreatmentDto {
    return {
      id: t.id,
      patientId: t.patientId,
      patientName: t.patient.name,
      patientSurname: t.patient.surname,
      eye: t.eye as unknown as EyeSide,
      date: t.date ? t.date.toISOString() : new Date().toISOString(),
      typeId: t.typeId,
      treatmentTypeName: t.treatmentType?.name ?? t.treatmentTypeName ?? null,
      drugId: t.drugId,
      drugName: t.drug?.name ?? t.drugName ?? null,
    };
  }
}
