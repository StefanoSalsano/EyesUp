import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional } from 'class-validator';
import { VisitStatus } from '@eyesup/contracts';

export class UpdateVisitDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ required: false, enum: VisitStatus })
  @IsOptional()
  @IsEnum(VisitStatus)
  status?: VisitStatus;

  @ApiProperty({ required: false })
  @IsOptional()
  values?: { valueDefId: number; value: string | number | boolean; eye?: string }[];
}
