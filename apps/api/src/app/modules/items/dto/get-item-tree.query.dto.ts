import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ItemStatus } from '@eyesup/contracts';

export class GetItemTreeQueryDto {
  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;

  @IsOptional()
  @IsString()
  label?: string;
}
