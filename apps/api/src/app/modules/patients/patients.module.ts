import { Module } from '@nestjs/common';
import { PatientsService } from './patients.service';
import { PatientsController } from './patients.controller';
import { PatientsConsentsService } from './patients-consents.service';
import { PatientsConsentsController } from './patients-consents.controller';
import { PrismaService } from '@eyesup/db';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [AuditLogsModule],
  controllers: [PatientsController, PatientsConsentsController],
  providers: [PatientsService, PatientsConsentsService, PrismaService],
})
export class PatientsModule {}
