import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Param,
  ParseIntPipe,
  Delete,
  Patch,
  Request,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { AppointmentResponseDto, BulkCreateAppointmentsResponseDto, CalendarDataResponseDto } from '@eyesup/contracts';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateAppointmentDto } from './dto/create-appointment.dto';
import { UpdateAppointmentDto } from './dto/update-appointment.dto';
import { CreateBulkAppointmentsDto } from './dto/create-bulk-appointments.dto';

@Controller('appointments')
@UseGuards(JwtAuthGuard)
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  /**
   * GET /appointments/calendar?from=YYYY-MM-DD&to=YYYY-MM-DD
   * Restituisce appointments + treatments nel range dato, per il calendario UI.
   */
  @Get('calendar')
  getCalendar(
    @Query('from') from: string,
    @Query('to') to: string,
  ): Promise<CalendarDataResponseDto> {
    return this.appointmentsService.getCalendarData(from, to);
  }

  @Get()
  findAll(
    @Query('patientId') patientId?: string,
    @Query('from') from?: string,
  ): Promise<AppointmentResponseDto[]> {
    return this.appointmentsService.findAll({ patientId: patientId ? parseInt(patientId, 10) : undefined, from });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<AppointmentResponseDto> {
    return this.appointmentsService.findOne(id);
  }

  @Post()
  create(
    @Request() req: { user: { userId: number } },
    @Body() createAppointmentDto: CreateAppointmentDto,
  ): Promise<AppointmentResponseDto> {
    return this.appointmentsService.create(createAppointmentDto);
  }

  /**
   * POST /appointments/bulk
   * Crea più appuntamenti contemporaneamente.
   * Ritorna gli appuntamenti creati e gli eventuali fallimenti con indice e motivo.
   */
  @Post('bulk')
  createBulk(
    @Request() req: { user: { userId: number } },
    @Body() body: CreateBulkAppointmentsDto,
  ): Promise<BulkCreateAppointmentsResponseDto> {
    return this.appointmentsService.createBulk(body.appointments);
  }

  @Patch(':id')
  update(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
    @Body() updateAppointmentDto: UpdateAppointmentDto,
  ): Promise<AppointmentResponseDto> {
    return this.appointmentsService.update(id, updateAppointmentDto);
  }

  @Delete(':id')
  remove(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AppointmentResponseDto> {
    return this.appointmentsService.remove(id);
  }

  /**
   * POST /appointments/:id/convert
   * Converte un appuntamento SCHEDULED in un Treatment e imposta status=COMPLETED.
   */
  @Post(':id/convert')
  convert(
    @Request() req: { user: { userId: number } },
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AppointmentResponseDto> {
    return this.appointmentsService.convert(id);
  }
}
