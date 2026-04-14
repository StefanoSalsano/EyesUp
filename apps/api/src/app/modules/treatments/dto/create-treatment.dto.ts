import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString } from 'class-validator';
import { EyeSide, TreatmentType } from '@eyesup/contracts';

export class CreateTreatmentDto {
  @ApiProperty()
  @IsInt()
  patientId: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsInt()
  drugId?: number;

  @ApiProperty({ required: false, enum: TreatmentType })
  @IsOptional()
  @IsEnum(TreatmentType)
  type?: TreatmentType;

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
  surgeon?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsDateString()
  expirationDate?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  lot?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  complications?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  untreated?: boolean;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  missing?: boolean;
}
