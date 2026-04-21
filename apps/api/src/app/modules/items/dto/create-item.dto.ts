import { EyeScope, ItemStatus } from '@eyesup/contracts';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
  IsBoolean,
} from 'class-validator';

export class CreateValueDefDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  label: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  type: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  seq?: number;

  @IsOptional() @Type(() => Number) min?: number | null;
  @IsOptional() @Type(() => Number) max?: number | null;
  @IsOptional() @Type(() => Number) interval?: number | null;

  @IsOptional() dataJson?: object | null;
  @IsOptional() metaJson?: object | null;
  @IsOptional() @IsString() @MaxLength(255) def?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  dictionaryId?: number | null;

  @IsOptional()
  @IsBoolean()
  isPersistent?: boolean;

  @IsOptional()
  @IsBoolean()
  isRequired?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  icd10?: string | null;
}

export class CreateItemDto {
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  templateVersionId: number;

  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  type: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  parentId?: number | null;

  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  label: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  seq?: number;

  @IsOptional()
  @IsEnum(EyeScope)
  eyeScope?: EyeScope;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateValueDefDto)
  values?: CreateValueDefDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateItemDto)
  children?: CreateItemDto[];
}
