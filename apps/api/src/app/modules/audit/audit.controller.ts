import { Body, Controller, Get, Post, Query, Res, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service';
import { AuditQueryDto, AuditSearchQueryDto } from './dto/audit-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Response } from 'express';

@UseGuards(JwtAuthGuard)
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get('search-values')
  async searchValues(@Query() query: AuditSearchQueryDto) {
    return this.auditService.searchValues(query.q, query.excludedIds);
  }

  @Post('query')
  async queryPatients(@Body() body: AuditQueryDto, @Query('page') page = '1', @Query('limit') limit = '20') {
    return this.auditService.queryPatients(body.valueDefIds, parseInt(page, 10), parseInt(limit, 10));
  }

  @Post('export')
  async exportPatientsCsv(@Body() body: AuditQueryDto, @Res() res: Response) {
    const csvContent = await this.auditService.exportPatientsCsv(body.valueDefIds);
    res.header('Content-Type', 'text/csv');
    res.attachment('audit_export.csv');
    return res.send(csvContent);
  }
}
