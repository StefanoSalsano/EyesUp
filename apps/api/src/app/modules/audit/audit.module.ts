import { Module } from '@nestjs/common';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';
import { DbModule } from '@eyesup/db';

@Module({
  imports: [DbModule],
  controllers: [AuditController],
  providers: [AuditService],
})
export class AuditModule {}
