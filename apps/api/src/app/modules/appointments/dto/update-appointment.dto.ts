import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { EyeSide, TimeSlot, AppointmentStatus } from '@eyesup/contracts';

export class UpdateAppointmentDto {
  @ApiProperty({ required: false, enum: EyeSide })
  @IsOptional()
  @IsEnum(EyeSide)
  eye?: EyeSide;

  @ApiProperty({ required: false, description: 'Data appuntamento (YYYY-MM-DD)' })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ required: false, enum: TimeSlot })
  @IsOptional()
  @IsEnum(TimeSlot)
  timeSlot?: TimeSlot;

  @ApiProperty({ required: false, enum: AppointmentStatus })
  @IsOptional()
  @IsEnum(AppointmentStatus)
  status?: AppointmentStatus;

  @ApiProperty({ required: false, description: 'ID Tipo Trattamento opzionale' })
  @IsOptional()
  @IsInt()
  typeId?: number;

  @ApiProperty({ required: false, description: 'ID Farmaco opzionale' })
  @IsOptional()
  @IsInt()
  drugId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ required: false, description: 'ID Trattamento collegato' })
  @IsOptional()
  @IsInt()
  treatmentId?: number;
}
