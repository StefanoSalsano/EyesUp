import { Module } from '@nestjs/common';
import { TreatmentsService } from './treatments.service';
import { TreatmentsController } from './treatments.controller';
import { PrismaService } from '@eyesup/db';

@Module({
  controllers: [TreatmentsController],
  providers: [TreatmentsService, PrismaService],
  exports: [TreatmentsService],
})
export class TreatmentsModule {}
