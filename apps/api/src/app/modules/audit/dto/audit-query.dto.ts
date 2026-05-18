import { IsArray, IsInt, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class AuditQueryDto {
  @IsArray()
  @IsInt({ each: true })
  valueDefIds!: number[];
}

export class AuditSearchQueryDto {
  @IsString()
  @IsOptional()
  q?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return [];
    if (Array.isArray(value)) return value.map(Number);
    return value.split(',').map(Number);
  })
  @IsArray()
  @IsInt({ each: true })
  excludedIds?: number[];
}
