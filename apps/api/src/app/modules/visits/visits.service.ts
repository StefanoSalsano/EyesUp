import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { Express } from 'express';
import 'multer';
import { PrismaService } from '@eyesup/db';
import { Pagination, VisitResponseDto, PaginationMeta, VisitStatus, EyeSide } from '@eyesup/contracts';
import { GetVisitsQueryDto } from './dto/get-visits.dto';
import { CreateVisitDto } from './dto/create-visit.dto';
import { UpdateVisitDto } from './dto/update-visit.dto';
import { Visit, VisitFile, VisitStatus as PrismaVisitStatus } from '@prisma/client';
import { ModuleRef } from '@nestjs/core';
import { ItemsService } from '../items/items.service';
import { VisitDetailsResponseDto, VisitFileResponseDto } from '@eyesup/contracts';

@Injectable()
export class VisitsService {
  constructor(
    private readonly db: PrismaService,
    private readonly moduleRef: ModuleRef,
  ) { }

  async findAll(query: GetVisitsQueryDto): Promise<Pagination<VisitResponseDto>> {
    const { patientId, page, limit } = query;

    const result = await this.db.prisma.visit
      .paginate({
        where: { patientId },
        orderBy: { date: 'desc' },
      })
      .withPages({
        limit,
        page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as { data: Visit[]; meta: PaginationMeta };

    return {
      data: data.map((visit) => ({
        ...visit,
        status: visit.status as VisitStatus,
        date: visit.date.toISOString(),
        createdAt: visit.createdAt.toISOString(),
        updatedAt: visit.updatedAt.toISOString(),
        closedBy: visit.closedBy,
      })),
      meta,
    };
  }

  async findOne(id: number): Promise<VisitDetailsResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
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
    });

    return {
      visit: {
        ...visit,
        status: visit.status as VisitStatus,
        date: visit.date.toISOString(),
        createdAt: visit.createdAt.toISOString(),
        updatedAt: visit.updatedAt.toISOString(),
        closedBy: visit.closedBy,
      },
      template: tree,
      values: values.map((v) => ({
        ...v,
        id: v.id.toString(),
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
        eye: v.eye as unknown as EyeSide,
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
          }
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
      await fs.unlink(fullPath).catch(err => {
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

  async create(dto: CreateVisitDto): Promise<VisitResponseDto> {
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

    const visit = await this.db.prisma.visit.create({
      data: {
        patient: { connect: { id: dto.patientId } },
        date: new Date(dto.date),
        status: (dto.status as unknown as PrismaVisitStatus) ?? PrismaVisitStatus.draft,
        templateVersion: { connect: { id: latestTemplate.id } },
        ...(dto.values && {
          clinicalValues: {
            create: dto.values.map((v) => ({
              patient: { connect: { id: dto.patientId } },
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

    return {
      ...visit,
      status: visit.status as VisitStatus,
      date: visit.date.toISOString(),
      createdAt: visit.createdAt.toISOString(),
      updatedAt: visit.updatedAt.toISOString(),
      closedBy: visit.closedBy,
    };
  }
  async update(id: number, dto: UpdateVisitDto): Promise<VisitResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    const updated = await this.db.prisma.visit.update({
      where: { id },
      data: {
        ...(dto.date && { date: new Date(dto.date) }),
        ...(dto.status && { status: dto.status as unknown as PrismaVisitStatus }),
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

    return {
      ...updated,
      status: updated.status as VisitStatus,
      date: updated.date.toISOString(),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      closedBy: updated.closedBy,
    };
  }

  async remove(id: number): Promise<VisitResponseDto> {
    const visit = await this.db.prisma.visit.findUnique({
      where: { id },
    });

    if (!visit) {
      throw new NotFoundException(`Visit with ID ${id} not found`);
    }

    const deleted = await this.db.prisma.visit.delete({
      where: { id },
    });

    return {
      ...deleted,
      status: deleted.status as VisitStatus,
      date: deleted.date.toISOString(),
      createdAt: deleted.createdAt.toISOString(),
      updatedAt: deleted.updatedAt.toISOString(),
      closedBy: deleted.closedBy,
    };
  }

  async getLatestTemplateVersion() {
    const latestTemplate = await this.db.prisma.templateVersion.findFirst({
      orderBy: { createdAt: 'desc' },
    });
    return latestTemplate || { id: 0 };
  }
}
