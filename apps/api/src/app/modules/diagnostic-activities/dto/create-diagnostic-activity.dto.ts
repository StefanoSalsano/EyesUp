import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { EyeSide } from '@eyesup/contracts';

export class CreateDiagnosticActivityDto {
  @ApiProperty()
  @IsInt()
  patientId: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  typeId?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  date?: string;

  @ApiProperty({ required: false, enum: EyeSide })
  @IsOptional()
  @IsEnum(EyeSide)
  eye?: EyeSide;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  operator?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  report?: string;
}
