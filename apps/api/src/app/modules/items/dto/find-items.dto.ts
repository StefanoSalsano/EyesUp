import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { FindAllDto } from '../../../dto/find-all.dto';

export class FindItemsDto extends FindAllDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  templateVersionId?: number;

  // per cercare top-level passa parentId=0 (lo convertiamo a null nel controller)
  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  parentId?: number;

  // se preferisci enum vero (ACTIVE/ARCHIVED) lo facciamo dopo sui DTO
  @IsOptional()
  @IsString()
  @IsIn(['ACTIVE', 'ARCHIVED'])
  status?: 'ACTIVE' | 'ARCHIVED';

  @IsOptional()
  @IsString()
  q?: string;
}
