import { CreateItemDto } from './create-item.dto';
import { EyeScope, ItemStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PartialType } from '@nestjs/swagger';

// Base: rende tutto opzionale
export class UpdateItemDto extends PartialType(CreateItemDto) {
  // override utile: parentId può essere:
  // - undefined (non lo tocchi)
  // - null (diventa top-level)
  // - number (nuovo parent)
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  parentId?: number | null;

  @IsOptional()
  @IsEnum(EyeScope)
  eyeScope?: EyeScope;

  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;
}
