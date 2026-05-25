import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreateAppointmentDto } from './create-appointment.dto';

export class CreateBulkAppointmentsDto {
  @ApiProperty({
    type: [CreateAppointmentDto],
    description: 'Lista di appuntamenti da creare in un unico batch',
    minItems: 1,
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateAppointmentDto)
  appointments: CreateAppointmentDto[];
}
