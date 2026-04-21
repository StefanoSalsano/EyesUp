import { Module } from '@nestjs/common';
import { TreatmentsService } from './treatments.service';
import { TreatmentsController } from './treatments.controller';
import { PrismaService } from '@eyesup/db';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';

@Module({
  imports: [AuditLogsModule],
  controllers: [TreatmentsController],
  providers: [TreatmentsService, PrismaService],
  exports: [TreatmentsService],
})
export class TreatmentsModule {}
