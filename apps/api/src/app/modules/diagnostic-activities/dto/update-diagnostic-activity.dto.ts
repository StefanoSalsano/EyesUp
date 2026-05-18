import { PartialType } from '@nestjs/swagger';
import { CreateDiagnosticActivityDto } from './create-diagnostic-activity.dto';

export class UpdateDiagnosticActivityDto extends PartialType(CreateDiagnosticActivityDto) {}
