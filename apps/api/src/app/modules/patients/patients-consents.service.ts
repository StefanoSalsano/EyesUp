import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { Express } from 'express';
import 'multer';
import { PrismaService } from '@eyesup/db';
import { PatientConsentResponseDto, ConsentType } from '@eyesup/contracts';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { AuditLogAction } from '@eyesup/contracts';

interface InternalPatientConsent {
  id: number;
  patientId: number;
  type: ConsentType | string;
  filename: string;
  mimetype?: string | null;
  path: string;
  size?: number | null;
  createdAt: Date;
  updatedAt: Date;
}

type PrismaWithConsents = PrismaService['prisma'] & {
  patientConsent: {
    findMany(args: { where: { patientId: number } }): Promise<InternalPatientConsent[]>;
    upsert(args: {
      where: { patientId_type: { patientId: number; type: string } };
      create: Record<string, unknown>;
      update: Record<string, unknown>;
    }): Promise<InternalPatientConsent>;
    findFirst(args: { where: { id: number; patientId: number } }): Promise<InternalPatientConsent | null>;
    delete(args: { where: { id: number } }): Promise<unknown>;
  };
};

@Injectable()
export class PatientsConsentsService {
  constructor(
    private readonly db: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findConsents(patientId: number): Promise<PatientConsentResponseDto[]> {
    const patient = await this.db.prisma.patient.findUnique({
      where: { id: patientId }
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${patientId} not found`);
    }

    // Since we ignore prisma type generation in this environment,
    // we use a workaround by typing with a custom interface if PatientConsent is not found.
    const dbClient = this.db.prisma as unknown as PrismaWithConsents;

    if (!dbClient.patientConsent) {
       return [];
    }

    const consents = await dbClient.patientConsent.findMany({
      where: { patientId },
    });

    return consents.map((c: InternalPatientConsent) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }));
  }

  async uploadConsent(
    patientId: number,
    type: string,
    file: Express.Multer.File,
    userId?: number
  ): Promise<PatientConsentResponseDto> {
    const patient = await this.db.prisma.patient.findUnique({
      where: { id: patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${patientId} not found`);
    }

    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const storagePath = join(process.cwd(), 'storage');
    const docsPath = join(storagePath, 'files');

    await fs.mkdir(docsPath, { recursive: true });

    const ext = file.originalname.split('.').pop() || '';
    const timestamp = Date.now() + Math.floor(Math.random() * 1000);
    const filename = `consent_${type.toLowerCase()}_${patientId}_${timestamp}.${ext}`;
    const filePath = join(docsPath, filename);
    const relativePath = `/files/${filename}`;

    try {
      await fs.writeFile(filePath, file.buffer);

      const dbClient = this.db.prisma as unknown as PrismaWithConsents;

      const dbFile = await dbClient.patientConsent.upsert({
        where: {
          patientId_type: {
            patientId,
            type,
          }
        },
        create: {
          patientId,
          type,
          filename: file.originalname,
          path: relativePath,
          mimetype: file.mimetype,
          size: file.size,
        },
        update: {
          filename: file.originalname,
          path: relativePath,
          mimetype: file.mimetype,
          size: file.size,
        }
      });

      if (userId) {
        await this.auditLogsService.createLog(userId, 'patient', patientId, 'UPLOAD_CONSENT' as AuditLogAction);
      }

      return {
        ...dbFile,
        createdAt: dbFile.createdAt.toISOString(),
        updatedAt: dbFile.updatedAt.toISOString(),
      };
    } catch (error) {
      console.error(`Failed to save consent file ${file.originalname}:`, error);
      throw new BadRequestException('Failed to process consent file');
    }
  }

  async removeConsent(patientId: number, consentId: number, userId?: number): Promise<{ success: boolean }> {
    const dbClient = this.db.prisma as unknown as PrismaWithConsents;
    const file = await dbClient.patientConsent.findFirst({
      where: { id: consentId, patientId },
    });

    if (!file) {
      throw new NotFoundException(`Consent file with ID ${consentId} not found`);
    }

    try {
      const fullPath = join(process.cwd(), 'storage', file.path);
      await fs.unlink(fullPath).catch((err) => {
        console.error(`Error deleting physical file: ${fullPath}`, err);
      });

      await dbClient.patientConsent.delete({
        where: { id: consentId },
      });

      if (userId) {
        await this.auditLogsService.createLog(userId, 'patient', patientId, 'DELETE_CONSENT' as AuditLogAction);
      }

      return { success: true };
    } catch (error) {
      console.error('Failed to remove consent file', error);
      throw new BadRequestException('Could not remove consent file');
    }
  }
}
