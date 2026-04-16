import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  Request,
  Body,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import 'multer';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PatientConsentResponseDto } from '@eyesup/contracts';
import { PatientsConsentsService } from './patients-consents.service';

@Controller('patients/:patientId/consents')
@UseGuards(JwtAuthGuard)
export class PatientsConsentsController {
  constructor(private readonly patientsConsentsService: PatientsConsentsService) {}

  @Get()
  findConsents(@Param('patientId', ParseIntPipe) patientId: number): Promise<PatientConsentResponseDto[]> {
    return this.patientsConsentsService.findConsents(patientId);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  uploadConsent(
    @Request() req: { user: { userId: number } },
    @Param('patientId', ParseIntPipe) patientId: number,
    @Body('type') type: string,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<PatientConsentResponseDto> {
    return this.patientsConsentsService.uploadConsent(patientId, type, file, req.user.userId);
  }

  @Delete(':consentId')
  removeConsent(
    @Request() req: { user: { userId: number } },
    @Param('patientId', ParseIntPipe) patientId: number,
    @Param('consentId', ParseIntPipe) consentId: number,
  ): Promise<{ success: boolean }> {
    return this.patientsConsentsService.removeConsent(patientId, consentId, req.user.userId);
  }
}
