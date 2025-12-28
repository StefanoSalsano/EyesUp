import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { EyeScope, ItemStatus } from '@prisma/client';

export class CreateItemDto {
  @Type(() => Number)
  @IsInt()
  templateVersionId: number;

  @IsString()
  @IsNotEmpty()
  code: string;

  @IsString()
  @IsNotEmpty()
  label: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  seq: number;

  @IsString()
  @IsNotEmpty()
  type: string;

  @IsOptional()
  @IsEnum(EyeScope)
  eyeScope?: EyeScope;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  parentId?: number | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;
}
