import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsEmail,
  IsUrl,
  IsISO8601,
  IsIn,
  MinLength,
  MaxLength,
  IsEnum,
} from 'class-validator';
import { PatientGender } from '@eyesup/contracts';

export class CreatePatientDto {
  // FK verso Build
  @IsOptional()
  @IsInt()
  buildId?: number;

  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(1)
  surname!: string;

  // Codice fiscale italiano: 16 caratteri
  @IsString()
  @MaxLength(16)
  @MinLength(16)
  @Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase() : value))
  fiscalCode!: string;

  @IsEnum(PatientGender)
  gender!: PatientGender;

  @IsString()
  ethnicity!: string;

  @IsISO8601()
  @Transform(({ value }) => (value ? new Date(value) : value), { toClassOnly: true })
  birthDate!: Date;

  @IsString()
  birthPlace!: string;

  // indirizzo (opzionali)
  @IsOptional() @IsString() formatted_address?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() postal_code?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() district?: string;

  // contatti
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone_country?: string; // es. +39
  @IsOptional() @IsString() phone_main?: string;

  // extra
  @IsOptional() @IsString() info?: string;

  @IsOptional() @IsUrl() avatar?: string;
  @IsOptional() @IsUrl() avatar_thumb?: string;
  @IsOptional() @IsUrl() avatar_thumb_circle?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  lock?: number;

  @IsOptional()
  @IsISO8601()
  @Transform(({ value }) => (value ? new Date(value) : value), { toClassOnly: true })
  lockTimestamp?: Date;
}
