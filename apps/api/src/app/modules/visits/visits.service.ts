import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { Express } from 'express';
import 'multer';
import { PrismaService } from '@eyesup/db';
import { Pagination, VisitResponseDto, PaginationMeta, VisitStatus, EyeSide, AuditLogAction } from '@eyesup/contracts';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { GetVisitsQueryDto } from './dto/get-visits.dto';
import { CreateVisitDto } from './dto/create-visit.dto';
import { UpdateVisitDto } from './dto/update-visit.dto';
import { Visit, VisitFile, VisitStatus as PrismaVisitStatus } from '@prisma/client';
import { ModuleRef } from '@nestjs/core';
import { ItemsService } from '../items/items.service';
import { VisitDetailsResponseDto, VisitFileResponseDto } from '@eyesup/contracts';

// Flag per disabilitare il limite di una visita al giorno (utile per i test, da configurare nell'env)
const ALLOW_MULTIPLE_VISITS_PER_DAY = process.env.ALLOW_MULTIPLE_VISITS === 'true';

@Injectable()
export class VisitsService {
  constructor(
    private readonly db: PrismaService,
    private readonly moduleRef: ModuleRef,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: GetVisitsQueryDto): Promise<Pagination<VisitResponseDto>> {
    const { patientId, page, limit } = query;

    const result = await this.db.prisma.visit
      .paginate({
        where: { patientId },
        orderBy: { date: 'desc' },
        include: {
          files: {
            select: {
              type: true,
            },
          },
        },
      })
      .withPages({
        limit,
        page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as {
      data: (Visit & { files: { type: string }[] })[];
      meta: PaginationMeta;
    };

    return {
      data: data.map((visit) => ({
        ...visit,
        status: visit.status as VisitStatus,
        date: visit.date.toISOString(),
        createdAt: visit.createdAt.toISOString(),
        updatedAt: visit.updatedAt.toISOString(),
        createdBy: visit.createdBy,
        updatedBy: visit.updatedBy,
        closedBy: visit.closedBy,
        closedAt: visit.closedAt?.toISOString() ?? null,
        hasImages: visit.files?.some((f) => f.type === 'image') ?? false,
        hasDocuments: visit.files?.some((f) => f.type === 'file') ?? false,
      })),
      meta,
    };
  }

  async findOne(id: number): Promise<VisitDetailsResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
      include: {
        files: {
          select: {
            type: true,
          },
        },
      },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    let tree;

    let templateVersionId = visit.templateVersionId;

    if (!templateVersionId) {
      const latestTemplate = await this.db.prisma.templateVersion.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      templateVersionId = latestTemplate?.id || 0;
    }

    if (templateVersionId) {
      // Use ModuleRef to avoid circular dependency
      const itemsService = this.moduleRef.get(ItemsService, { strict: false });
      tree = await itemsService.getTree(templateVersionId, {});
    } else {
      // Fallback if absolutely no template version exists in DB
      tree = { templateVersionId: 0, items: [] };
    }

    const values = await this.db.prisma.clinicalValue.findMany({
      where: { visitId: id },
      include: { valueDef: { select: { isPersistent: true, code: true } } },
    });

    return {
      visit: {
        ...visit,
        status: visit.status as VisitStatus,
        date: visit.date.toISOString(),
        createdAt: visit.createdAt.toISOString(),
        updatedAt: visit.updatedAt.toISOString(),
        createdBy: visit.createdBy,
        updatedBy: visit.updatedBy,
        closedBy: visit.closedBy,
        closedAt: visit.closedAt?.toISOString() ?? null,
        hasImages: visit.files?.some((f) => f.type === 'image') ?? false,
        hasDocuments: visit.files?.some((f) => f.type === 'file') ?? false,
      },
      template: tree,
      values: values.map((v) => ({
        ...v,
        id: v.id.toString(),
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
        eye: v.eye as unknown as EyeSide,
        isPersistent: v.valueDef?.isPersistent ?? false,
        code: v.valueDef?.code ?? null,
      })),
    };
  }

  async findFiles(id: number): Promise<VisitFileResponseDto[]> {
    const files = await this.db.prisma.visitFile.findMany({
      where: { visitId: id },
      orderBy: { filename: 'asc' }, // Or createdAt
    });

    return files.map((file: VisitFile) => ({
      ...file,
      createdAt: file.createdAt.toISOString(),
      updatedAt: file.updatedAt.toISOString(),
    }));
  }

  async uploadFiles(id: number, files: Express.Multer.File[]): Promise<VisitFileResponseDto[]> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    const savedFiles: VisitFileResponseDto[] = [];

    // Ensure directories exist
    const storagePath = join(process.cwd(), 'storage');
    const imagesPath = join(storagePath, 'images');
    const docsPath = join(storagePath, 'files');

    await fs.mkdir(imagesPath, { recursive: true });
    await fs.mkdir(docsPath, { recursive: true });

    for (const file of files) {
      const isImage = file.mimetype.startsWith('image/');
      const fileType = isImage ? 'image' : 'file';
      const dirPath = isImage ? imagesPath : docsPath;

      // Generate a unique filename: prefix_visit_ID_TIMESTAMP.ext
      const ext = file.originalname.split('.').pop() || '';
      const prefix = isImage ? 'img_visit' : 'file_visit';
      const timestamp = Date.now() + Math.floor(Math.random() * 1000);
      const filename = `${prefix}_${id}_${timestamp}.${ext}`;
      const filePath = join(dirPath, filename);
      const relativePath = `/${isImage ? 'images' : 'files'}/${filename}`;

      try {
        await fs.writeFile(filePath, file.buffer);

        const dbFile = await this.db.prisma.visitFile.create({
          data: {
            visitId: id,
            filename: file.originalname,
            path: relativePath,
            type: fileType,
            mimetype: file.mimetype,
            size: file.size,
          },
        });

        savedFiles.push({
          ...dbFile,
          createdAt: dbFile.createdAt.toISOString(),
          updatedAt: dbFile.updatedAt.toISOString(),
        });
      } catch (error) {
        console.error(`Failed to save file ${file.originalname}:`, error);
        // Continue uploading other files even if one fails
      }
    }

    return savedFiles;
  }

  async removeFile(visitId: number, fileId: number): Promise<{ success: boolean }> {
    const file = await this.db.prisma.visitFile.findFirst({
      where: { id: fileId, visitId },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found for visit ${visitId}`);
    }

    try {
      // 1. Delete physical file
      const fullPath = join(process.cwd(), 'storage', file.path);
      await fs.unlink(fullPath).catch((err) => {
        console.error(`Error deleting physical file: ${fullPath}`, err);
        // Continue even if file is missing from disk
      });

      // 2. Delete database record
      await this.db.prisma.visitFile.delete({
        where: { id: fileId },
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to remove file', error);
      throw new BadRequestException('Could not remove file');
    }
  }

  async create(dto: CreateVisitDto, userId?: number): Promise<VisitResponseDto> {
    const patient = await this.db.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${dto.patientId} not found`);
    }

    const latestTemplate = await this.db.prisma.templateVersion.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    if (!latestTemplate) {
      throw new NotFoundException('No template version found. Cannot create visit.');
    }

    // Check for duplicate visit on the same day
    const targetDate = new Date(dto.date);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const existingVisit = await this.db.prisma.visit.findFirst({
      where: {
        patientId: dto.patientId,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    if (!ALLOW_MULTIPLE_VISITS_PER_DAY && existingVisit) {
      throw new BadRequestException('Ci dispiace, esiste già una visita per questo paziente in questa data.');
    }

    // Retrieve previous visit to inherit persistent values
    let inheritedValuesToCreate: {
      patient: { connect: { id: number } };
      valueDef: { connect: { id: number } };
      valText: string | null;
      valNum: number | null;
      valBool: boolean | null;
      eye: 'none' | 'left' | 'right';
    }[] = [];
    const previousVisit = await this.db.prisma.visit.findFirst({
      where: { patientId: dto.patientId },
      orderBy: { date: 'desc' },
      include: {
        clinicalValues: {
          include: {
            valueDef: {
              include: { itemDef: true },
            },
          },
        },
      },
    });

    if (previousVisit) {
      const explicitValueDefIds = new Set(dto.values?.map((v) => v.valueDefId) || []);

      const inheritedCv = previousVisit.clinicalValues.filter(
        (cv) => cv.valueDef?.isPersistent === true && !explicitValueDefIds.has(cv.valueDefId),
      );

      inheritedValuesToCreate = inheritedCv.map((cv) => ({
        patient: { connect: { id: dto.patientId } },
        valueDef: { connect: { id: cv.valueDefId } },
        valText: cv.valText,
        valNum: cv.valNum,
        valBool: cv.valBool,
        eye: (cv.eye as unknown as 'none' | 'left' | 'right') || 'none',
      }));
    }

    // Merge explicitly provided values with inherited values
    const valuesToCreate = [
      ...(dto.values
        ? dto.values.map((v) => ({
            patient: { connect: { id: dto.patientId } },
            valueDef: { connect: { id: v.valueDefId } },
            valText: typeof v.value === 'string' ? v.value : null,
            valNum: typeof v.value === 'number' ? v.value : null,
            valBool: typeof v.value === 'boolean' ? v.value : null,
            eye: (v.eye as unknown as 'none' | 'left' | 'right') || 'none',
          }))
        : []),
      ...inheritedValuesToCreate,
    ];

    let creatorName: string | null = null;
    let closedBy: string | null = null;
    let closedAt: Date | null = null;

    if (userId) {
      const user = await this.db.prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        creatorName = [user.name, user.surname].filter(Boolean).join(' ') || user.email;
      }
    }

    if (dto.status === 'closed' && creatorName) {
      closedBy = creatorName;
      closedAt = new Date();
    }

    const visit = await this.db.prisma.visit.create({
      data: {
        patient: { connect: { id: dto.patientId } },
        date: new Date(dto.date),
        status: (dto.status as unknown as PrismaVisitStatus) ?? PrismaVisitStatus.draft,
        templateVersion: { connect: { id: latestTemplate.id } },
        createdBy: creatorName,
        updatedBy: creatorName,
        closedBy,
        closedAt,
        ...(valuesToCreate.length > 0 && {
          clinicalValues: {
            create: valuesToCreate,
          },
        }),
      },
    });

    if (userId) {
      await this.auditLogsService.createLog(userId, 'visit', visit.id, AuditLogAction.CREATE);
      if (dto.status === 'closed') {
        await this.auditLogsService.createLog(userId, 'visit', visit.id, AuditLogAction.CLOSE);
      }
    }

    return {
      ...visit,
      status: visit.status as VisitStatus,
      date: visit.date.toISOString(),
      createdAt: visit.createdAt.toISOString(),
      updatedAt: visit.updatedAt.toISOString(),
      createdBy: visit.createdBy,
      updatedBy: visit.updatedBy,
      closedBy: visit.closedBy,
      closedAt: visit.closedAt?.toISOString() ?? null,
    };
  }
  async update(id: number, dto: UpdateVisitDto, userId?: number): Promise<VisitResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    let updaterName: string | null = null;
    let closedBy = visit.closedBy;
    let closedAt = visit.closedAt;

    if (userId) {
      const user = await this.db.prisma.user.findUnique({ where: { id: userId } });
      if (user) {
        updaterName = [user.name, user.surname].filter(Boolean).join(' ') || user.email;
      }
    }

    if (dto.status === 'closed' && visit.status !== 'closed') {
      closedBy = updaterName ?? closedBy;
      closedAt = new Date();
    }

    const updated = await this.db.prisma.visit.update({
      where: { id },
      data: {
        ...(dto.date && { date: new Date(dto.date) }),
        ...(dto.status && { status: dto.status as unknown as PrismaVisitStatus }),
        ...(updaterName && { updatedBy: updaterName }),
        ...(closedBy !== visit.closedBy && { closedBy }),
        ...(closedAt !== visit.closedAt && { closedAt }),
        ...(dto.values && {
          clinicalValues: {
            deleteMany: {},
            create: dto.values.map((v) => ({
              patient: { connect: { id: visit.patientId } },
              valueDef: { connect: { id: v.valueDefId } },
              valText: typeof v.value === 'string' ? v.value : null,
              valNum: typeof v.value === 'number' ? v.value : null,
              valBool: typeof v.value === 'boolean' ? v.value : null,
              eye: (v.eye as unknown as 'none' | 'left' | 'right') || 'none',
            })),
          },
        }),
      },
    });

    if (userId) {
      if (dto.status === 'closed' && visit.status !== 'closed') {
        await this.auditLogsService.createLog(userId, 'visit', updated.id, AuditLogAction.CLOSE);
      } else {
        await this.auditLogsService.createLog(userId, 'visit', updated.id, AuditLogAction.UPDATE);
      }
    }

    return {
      ...updated,
      status: updated.status as VisitStatus,
      date: updated.date.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      createdBy: updated.createdBy,
      updatedBy: updated.updatedBy,
      closedBy: updated.closedBy,
      closedAt: updated.closedAt?.toISOString() ?? null,
    };
  }

  async remove(id: number, userId?: number): Promise<VisitResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
      include: { files: true },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    // Delete physical files
    if (visit.files && visit.files.length > 0) {
      for (const file of visit.files) {
        const fullPath = join(process.cwd(), 'storage', file.path);
        await fs.unlink(fullPath).catch((err) => {
          console.error(`Error deleting physical file during visit deletion: ${fullPath}`, err);
        });
      }
    }

    const deleted = await this.db.prisma.visit.delete({
      where: { id },
    });

    if (userId) {
      await this.auditLogsService.createLog(userId, 'visit', id, AuditLogAction.DELETE);
    }

    return {
      ...deleted,
      status: deleted.status as VisitStatus,
      date: deleted.date.toISOString(),
      createdAt: deleted.createdAt.toISOString(),
      updatedAt: deleted.updatedAt.toISOString(),
      createdBy: deleted.createdBy,
      updatedBy: deleted.updatedBy,
      closedBy: deleted.closedBy,
      closedAt: deleted.closedAt?.toISOString() ?? null,
    };
  }

  async getLatestTemplateVersion() {
    const latestTemplate = await this.db.prisma.templateVersion.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    return latestTemplate || { id: 0 };
  }
}
