import { Type } from 'class-transformer';
import { IsInt, IsOptional } from 'class-validator';
import { VisitListQueryDto } from '@eyesup/contracts';

export class GetVisitsQueryDto implements VisitListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  limit?: number = 20;

  @Type(() => Number)
  @IsInt()
  patientId!: number;
}
