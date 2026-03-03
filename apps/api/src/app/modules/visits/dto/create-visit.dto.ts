import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { VisitStatus } from '@eyesup/contracts';

export class CreateVisitDto {
  @ApiProperty()
  @IsInt()
  patientId: number;

  @ApiProperty()
  @IsDateString()
  date: string;

  @ApiProperty({ required: false, enum: VisitStatus })
  @IsOptional()
  @IsEnum(VisitStatus)
  status?: VisitStatus;

  @ApiProperty({ type: () => [CreateClinicalValueDto], required: false })
  @IsOptional()
  values?: CreateClinicalValueDto[];
}

export class CreateClinicalValueDto {
  @ApiProperty()
  @IsInt()
  valueDefId: number;

  @ApiProperty()
  value: string | number | boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  eye?: string; // 'none' | 'left' | 'right'
}
