import { Module } from '@nestjs/common';
import { DiagnosticActivitiesService } from './diagnostic-activities.service';
import { DiagnosticActivitiesController } from './diagnostic-activities.controller';
import { PrismaService } from '@eyesup/db';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [AuditLogsModule],
  controllers: [DiagnosticActivitiesController],
  providers: [DiagnosticActivitiesService, PrismaService],
  exports: [DiagnosticActivitiesService],
})
export class DiagnosticActivitiesModule {}
