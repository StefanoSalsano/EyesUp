import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';
import { CreateTreatmentTypeDto as ICreateTreatmentTypeDto } from '@eyesup/contracts';

export class CreateTreatmentTypeDto implements ICreateTreatmentTypeDto {
  @ApiProperty({ description: 'Nome del tipo di trattamento', maxLength: 255 })
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ required: false, description: 'Se il trattamento prevede l\'uso di un farmaco', default: false })
  @IsBoolean()
  @IsOptional()
  hasDrug?: boolean;
}
