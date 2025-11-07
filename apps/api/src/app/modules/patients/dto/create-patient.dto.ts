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
  IsNotEmpty,
} from 'class-validator';
import { PatientGender } from '@eyesup/contracts';

export class CreatePatientDto {
  // FK verso Build
  @IsOptional()
  @IsInt()
  buildId?: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  surname!: string;

  // Codice fiscale italiano: 16 caratteri
  @IsString()
  @IsNotEmpty()
  @MaxLength(16)
  @MinLength(16)
  @Transform(({ value }) => (typeof value === 'string' ? value.toUpperCase() : value))
  fiscalCode!: string;

  @IsEnum(PatientGender)
  @IsNotEmpty()
  gender!: PatientGender;

  @IsString()
  @IsNotEmpty()
  ethnicity!: string;

  @IsISO8601()
  @IsNotEmpty()
  birthDate!: string;

  @IsString()
  @IsNotEmpty()
  birthPlace!: string;

  // indirizzo (opzionali)
  @IsOptional() @IsString() formattedAddress?: string;
  @IsOptional() @IsString() city?: string;
  @IsOptional() @IsString() postalCode?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() district?: string;

  // contatti
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phoneCountry?: string; // es. +39
  @IsOptional() @IsString() phoneMain?: string;

  // extra
  @IsOptional() @IsString() info?: string;

  @IsOptional() @IsUrl() avatar?: string;
  @IsOptional() @IsUrl() avatarThumb?: string;
  @IsOptional() @IsUrl() avatarThumbCircle?: string;

  @IsOptional()
  @IsInt()
  @IsIn([0, 1])
  lock?: number;

  @IsOptional()
  @IsISO8601()
  lockTimestamp?: string;
}
