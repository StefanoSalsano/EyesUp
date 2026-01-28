import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ItemStatus } from '@eyesup/contracts';

export class GetItemTreeQueryDto {
  @IsOptional()
  @IsEnum(ItemStatus)
  status?: ItemStatus;

  @IsOptional()
  @IsString()
  itemLabel?: string;

  @IsOptional()
  @IsString()
  valueLabel?: string;
}
