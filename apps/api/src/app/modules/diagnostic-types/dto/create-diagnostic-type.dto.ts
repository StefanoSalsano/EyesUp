import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';
import { CreateDiagnosticTypeDto as ICreateDiagnosticTypeDto } from '@eyesup/contracts';

export class CreateDiagnosticTypeDto implements ICreateDiagnosticTypeDto {
  @ApiProperty({ description: 'Nome del tipo di attività diagnostica', maxLength: 255 })
  @IsString()
  @MaxLength(255)
  name: string;
}
