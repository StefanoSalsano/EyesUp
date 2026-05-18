import { Module } from '@nestjs/common';
import { DiagnosticTypesService } from './diagnostic-types.service';
import { DiagnosticTypesController } from './diagnostic-types.controller';
import { PrismaService } from '@eyesup/db';

@Module({
  controllers: [DiagnosticTypesController],
  providers: [DiagnosticTypesService, PrismaService],
  exports: [DiagnosticTypesService],
})
export class DiagnosticTypesModule {}
