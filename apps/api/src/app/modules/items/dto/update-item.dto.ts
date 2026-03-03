import { CreateItemDto } from './create-item.dto';
import { EyeScope, ItemStatus } from '@eyesup/contracts';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { PartialType } from '@nestjs/swagger';

export class UpdateItemDto extends PartialType(CreateItemDto) {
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
