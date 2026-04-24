import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { EyeSide } from '@eyesup/contracts';
import { TimeSlot } from '@eyesup/contracts';

export class CreateAppointmentDto {
  @ApiProperty({ description: 'ID del paziente' })
  @IsInt()
  patientId: number;

  @ApiProperty({ enum: EyeSide, description: 'Occhio (left | right)' })
  @IsEnum(EyeSide)
  eye: EyeSide;

  @ApiProperty({ description: 'Data appuntamento (YYYY-MM-DD)' })
  @IsDateString()
  date: string;

  @ApiProperty({ enum: TimeSlot, description: 'Slot orario: MORNING | AFTERNOON' })
  @IsEnum(TimeSlot)
  timeSlot: TimeSlot;

  @ApiProperty({ required: false, description: 'ID Tipo Trattamento opzionale' })
  @IsOptional()
  @IsInt()
  typeId?: number;

  @ApiProperty({ required: false, description: 'ID Farmaco opzionale' })
  @IsOptional()
  @IsInt()
  drugId?: number;

  @ApiProperty({ required: false, description: 'Note libere' })
  @IsOptional()
  @IsString()
  notes?: string;
}
