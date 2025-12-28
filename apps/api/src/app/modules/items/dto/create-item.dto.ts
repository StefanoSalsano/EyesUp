import { EyeScope, ItemStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateItemDto {
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  templateVersionId: number;

  // legacy: father | list | picker | text | input (nel CSV: type)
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
  code: string;

  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  label: string;

  @IsNotEmpty()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  seq: number;

  @IsOptional()
  @IsEnum(EyeScope)
  eyeScope?: EyeScope; // default: single

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus; // default: ACTIVE
}
