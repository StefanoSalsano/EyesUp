import { Module } from '@nestjs/common';
import { TreatmentTypesService } from './treatment-types.service';
import { TreatmentTypesController } from './treatment-types.controller';
import { PrismaService } from '@eyesup/db';

@Module({
  controllers: [TreatmentTypesController],
  providers: [TreatmentTypesService, PrismaService],
  exports: [TreatmentTypesService],
})
export class TreatmentTypesModule {}
