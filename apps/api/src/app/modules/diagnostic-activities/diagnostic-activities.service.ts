import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { Express } from 'express';
import 'multer';
import { PrismaService } from '@eyesup/db';
import {
  EyeSide,
  DiagnosticActivityResponseDto,
  DiagnosticActivityFileResponseDto,
  Pagination,
  PaginationMeta,
  AuditLogAction,
} from '@eyesup/contracts';
import { GetDiagnosticActivitiesQueryDto } from './dto/get-diagnostic-activities.dto';
import { CreateDiagnosticActivityDto } from './dto/create-diagnostic-activity.dto';
import { UpdateDiagnosticActivityDto } from './dto/update-diagnostic-activity.dto';
import { DiagnosticActivity, DiagnosticActivityFile, DiagnosticType } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class DiagnosticActivitiesService {
  constructor(
    private readonly db: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: GetDiagnosticActivitiesQueryDto): Promise<Pagination<DiagnosticActivityResponseDto>> {
    const { patientId, page = 1, limit = 10 } = query;

    const result = await this.db.prisma.diagnosticActivity
      .paginate({
        where: patientId ? { patientId } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          files: true,
          diagnosticType: true,
        },
      })
      .withPages({
        limit,
        page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as {
      data: (DiagnosticActivity & { files: DiagnosticActivityFile[]; diagnosticType: DiagnosticType | null })[];
      meta: PaginationMeta;
    };

    return {
      data: data.map((a) => this.mapToDto(a)),
      meta,
    };
  }

  async findOne(id: number): Promise<DiagnosticActivityResponseDto> {
    const activity = await this.db.prisma.diagnosticActivity.findUnique({
      where: { id },
      include: {
        files: true,
        diagnosticType: true,
      },
    });

    if (!activity) {
      throw new NotFoundException(`DiagnosticActivity with ID ${id} not found`);
    }

    return this.mapToDto(activity);
  }

  async create(dto: CreateDiagnosticActivityDto, userId: number): Promise<DiagnosticActivityResponseDto> {
    const patient = await this.db.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${dto.patientId} not found`);
    }

    // Snapshot del tipo diagnostico
    let diagnosticTypeName: string | null = null;
    if (dto.typeId) {
      const diagnosticType = await this.db.prisma.diagnosticType.findUnique({ where: { id: dto.typeId } });
      if (diagnosticType) {
        diagnosticTypeName = diagnosticType.name;
      }
    }

    const activity = await this.db.prisma.diagnosticActivity.create({
      data: {
        patient: { connect: { id: dto.patientId } },
        ...(dto.typeId && { diagnosticType: { connect: { id: dto.typeId } } }),
        diagnosticTypeName,
        date: dto.date ? new Date(dto.date) : null,
        eye: dto.eye as unknown as EyeSide,
        operator: dto.operator,
        report: dto.report,
      },
    });

    await this.auditLogsService.createLog(userId, 'diagnostic_activity', activity.id, AuditLogAction.CREATE);

    return this.mapToDto(activity);
  }

  async update(id: number, dto: UpdateDiagnosticActivityDto, userId: number): Promise<DiagnosticActivityResponseDto> {
    const activity = await this.db.prisma.diagnosticActivity.findUnique({
      where: { id },
    });

    if (!activity) {
      throw new NotFoundException(`DiagnosticActivity with ID ${id} not found`);
    }

    // Aggiorna lo snapshot del tipo diagnostico se typeId cambia
    let diagnosticTypeNameUpdate: string | null | undefined = undefined;
    if (dto.typeId !== undefined) {
      if (dto.typeId !== null) {
        const diagnosticType = await this.db.prisma.diagnosticType.findUnique({ where: { id: dto.typeId } });
        if (diagnosticType) {
          diagnosticTypeNameUpdate = diagnosticType.name;
        }
      } else {
        // Tipo rimosso esplicitamente: azzera lo snapshot
        diagnosticTypeNameUpdate = null;
      }
    }

    const updated = await this.db.prisma.diagnosticActivity.update({
      where: { id },
      data: {
        ...(dto.typeId !== undefined && dto.typeId !== null
          ? { diagnosticType: { connect: { id: dto.typeId } } }
          : {}),
        ...(dto.typeId === null && activity.typeId !== null ? { diagnosticType: { disconnect: true } } : {}),
        ...(diagnosticTypeNameUpdate !== undefined && { diagnosticTypeName: diagnosticTypeNameUpdate }),
        ...(dto.date !== undefined && { date: dto.date ? new Date(dto.date) : null }),
        ...(dto.eye !== undefined && { eye: dto.eye as unknown as EyeSide }),
        ...(dto.operator !== undefined && { operator: dto.operator }),
        ...(dto.report !== undefined && { report: dto.report }),
      },
    });

    await this.auditLogsService.createLog(userId, 'diagnostic_activity', id, AuditLogAction.UPDATE);

    return this.mapToDto(updated);
  }

  async remove(id: number, userId: number): Promise<DiagnosticActivityResponseDto> {
    const activity = await this.db.prisma.diagnosticActivity.findUnique({
      where: { id },
      include: { files: true },
    });

    if (!activity) {
      throw new NotFoundException(`DiagnosticActivity with ID ${id} not found`);
    }

    // Elimina i file fisici
    if (activity.files && activity.files.length > 0) {
      for (const file of activity.files) {
        const fullPath = join(process.cwd(), 'storage', file.path);
        await fs.unlink(fullPath).catch((err) => {
          console.error(`Error deleting physical file during diagnostic activity deletion: ${fullPath}`, err);
        });
      }
    }

    const deleted = await this.db.prisma.diagnosticActivity.delete({
      where: { id },
    });

    await this.auditLogsService.createLog(userId, 'diagnostic_activity', id, AuditLogAction.DELETE);

    return this.mapToDto(deleted);
  }

  async findFiles(id: number): Promise<DiagnosticActivityFileResponseDto[]> {
    const files = await this.db.prisma.diagnosticActivityFile.findMany({
      where: { diagnosticActivityId: id },
      orderBy: { filename: 'asc' },
    });

    return files.map(this.mapFileToDto);
  }

  async uploadFiles(id: number, files: Express.Multer.File[]): Promise<DiagnosticActivityFileResponseDto[]> {
    const activity = await this.db.prisma.diagnosticActivity.findUnique({
      where: { id },
    });

    if (!activity) {
      throw new NotFoundException(`DiagnosticActivity with ID ${id} not found`);
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    const savedFiles: DiagnosticActivityFileResponseDto[] = [];

    const storagePath = join(process.cwd(), 'storage');
    const imagesPath = join(storagePath, 'images');
    const docsPath = join(storagePath, 'files');

    await fs.mkdir(imagesPath, { recursive: true });
    await fs.mkdir(docsPath, { recursive: true });

    for (const file of files) {
      const isImage = file.mimetype.startsWith('image/');
      const fileType = isImage ? 'image' : 'file';
      const dirPath = isImage ? imagesPath : docsPath;

      const ext = file.originalname.split('.').pop() || '';
      const prefix = isImage ? 'img_diagnostic_activity' : 'file_diagnostic_activity';
      const timestamp = Date.now() + Math.floor(Math.random() * 1000);
      const filename = `${prefix}_${id}_${timestamp}.${ext}`;
      const filePath = join(dirPath, filename);
      const relativePath = `/${isImage ? 'images' : 'files'}/${filename}`;

      try {
        await fs.writeFile(filePath, file.buffer);

        const dbFile = await this.db.prisma.diagnosticActivityFile.create({
          data: {
            diagnosticActivityId: id,
            filename: file.originalname,
            path: relativePath,
            type: fileType,
            mimetype: file.mimetype,
            size: file.size,
          },
        });

        savedFiles.push(this.mapFileToDto(dbFile));
      } catch (error) {
        console.error(`Failed to save file ${file.originalname}:`, error);
      }
    }

    return savedFiles;
  }

  async removeFile(activityId: number, fileId: number): Promise<{ success: boolean }> {
    const file = await this.db.prisma.diagnosticActivityFile.findFirst({
      where: { id: fileId, diagnosticActivityId: activityId },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found for diagnostic activity ${activityId}`);
    }

    try {
      const fullPath = join(process.cwd(), 'storage', file.path);
      await fs.unlink(fullPath).catch((err) => {
        console.error(`Error deleting physical file: ${fullPath}`, err);
      });

      await this.db.prisma.diagnosticActivityFile.delete({
        where: { id: fileId },
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to remove file', error);
      throw new BadRequestException('Could not remove file');
    }
  }

  private mapToDto(
    activity: DiagnosticActivity & { files?: DiagnosticActivityFile[]; diagnosticType?: DiagnosticType | null },
  ): DiagnosticActivityResponseDto {
    const typeDeleted = !activity.typeId && !!activity.diagnosticTypeName;

    return {
      id: activity.id,
      patientId: activity.patientId,
      typeId: activity.typeId,
      diagnosticType: activity.diagnosticType
        ? {
            id: activity.diagnosticType.id,
            name: activity.diagnosticType.name,
            createdAt: activity.diagnosticType.createdAt.toISOString(),
            updatedAt: activity.diagnosticType.updatedAt.toISOString(),
          }
        : undefined,
      diagnosticTypeName: activity.diagnosticTypeName,
      typeDeleted,
      date: activity.date ? activity.date.toISOString() : null,
      eye: activity.eye as unknown as EyeSide,
      operator: activity.operator,
      report: activity.report,
      createdAt: activity.createdAt.toISOString(),
      updatedAt: activity.updatedAt.toISOString(),
      files: activity.files
        ? activity.files.map((f) => this.mapFileToDto(f))
        : undefined,
    };
  }

  private mapFileToDto(file: DiagnosticActivityFile): DiagnosticActivityFileResponseDto {
    return {
      id: file.id,
      diagnosticActivityId: file.diagnosticActivityId,
      filename: file.filename,
      type: file.type,
      mimetype: file.mimetype,
      path: file.path,
      size: file.size,
      createdAt: file.createdAt.toISOString(),
      updatedAt: file.updatedAt.toISOString(),
    };
  }
}
