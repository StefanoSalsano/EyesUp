import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs/promises';
import { join } from 'path';
import { Express } from 'express';
import 'multer';
import { PrismaService } from '@eyesup/db';
import { EyeSide, TreatmentResponseDto, TreatmentFileResponseDto, Pagination, PaginationMeta, AuditLogAction } from '@eyesup/contracts';
import { GetTreatmentsQueryDto } from './dto/get-treatments.dto';
import { CreateTreatmentDto } from './dto/create-treatment.dto';
import { UpdateTreatmentDto } from './dto/update-treatment.dto';
import { Treatment, TreatmentFile, Drug, TreatmentType } from '@prisma/client';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

// Flag per disabilitare il limite di un trattamento per occhio al giorno (default: false)
const ALLOW_MULTIPLE_TREATMENTS_PER_DAY = process.env.ALLOW_MULTIPLE_TREATMENTS === 'true';

@Injectable()
export class TreatmentsService {
  constructor(
    private readonly db: PrismaService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  async findAll(query: GetTreatmentsQueryDto): Promise<Pagination<TreatmentResponseDto>> {
    const { patientId, page = 1, limit = 10 } = query;

    const result = await this.db.prisma.treatment
      .paginate({
        where: patientId ? { patientId } : undefined,
        orderBy: { createdAt: 'desc' },
        include: {
          files: true,
          drug: true,
          treatmentType: true,
        },
      })
      .withPages({
        limit,
        page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as { data: (Treatment & { files: TreatmentFile[]; drug: Drug | null; treatmentType: TreatmentType | null })[]; meta: PaginationMeta };

    return {
      data: data.map((t) => this.mapTreatmentToDto(t)),
      meta,
    };
  }

  async findOne(id: number): Promise<TreatmentResponseDto> {
    const treatment = await this.db.prisma.treatment.findUnique({
      where: { id },
      include: {
        files: true,
        drug: true,
        treatmentType: true,
      },
    });

    if (!treatment) {
      throw new NotFoundException(`Treatment with ID ${id} not found`);
    }

    return this.mapTreatmentToDto(treatment);
  }

  async create(dto: CreateTreatmentDto, userId: number): Promise<TreatmentResponseDto> {
    const patient = await this.db.prisma.patient.findUnique({
      where: { id: dto.patientId },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID ${dto.patientId} not found`);
    }

    if (dto.date && !ALLOW_MULTIPLE_TREATMENTS_PER_DAY) {
      const targetDate = new Date(dto.date);
      const startOfDay = new Date(targetDate);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(targetDate);
      endOfDay.setHours(23, 59, 59, 999);

      const existingTreatment = await this.db.prisma.treatment.findFirst({
        where: {
          patientId: dto.patientId,
          eye: dto.eye as unknown as EyeSide,
          date: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      });

      if (existingTreatment) {
        throw new BadRequestException(
          `Ci dispiace, esiste già un trattamento per l'occhio ${dto.eye} in questa data per questo paziente.`,
        );
      }
    }

    // Snapshot del farmaco: recupera nome e brand prima di creare il trattamento
    let drugName: string | null = null;
    let drugBrand: string | null = null;
    if (dto.drugId) {
      const drug = await this.db.prisma.drug.findUnique({ where: { id: dto.drugId } });
      if (drug) {
        drugName = drug.name;
        drugBrand = drug.brand ?? null;
      }
    }

    // Snapshot del tipo di trattamento: recupera il tipo di trattamento prima di creare il trattamento
    let treatmentTypeName: string | null = null;
    if (dto.typeId) {
      const treatmentType = await this.db.prisma.treatmentType.findUnique({ where: { id: dto.typeId } });
      if (treatmentType) {
        treatmentTypeName = treatmentType.name;
        if (treatmentType.hasDrug && !dto.untreated && !dto.missing) {
          if (!dto.drugId || !dto.lot || !dto.expirationDate) {
            throw new BadRequestException('Il farmaco, il lotto e la data di scadenza sono obbligatori per questo tipo di trattamento.');
          }
        }
      }
    }

    const treatment = await this.db.prisma.treatment.create({
      data: {
        patient: { connect: { id: dto.patientId } },
        ...(dto.drugId && { drug: { connect: { id: dto.drugId } } }),
        ...(dto.typeId && { treatmentType: { connect: { id: dto.typeId } } }),
        drugName,
        drugBrand,
        treatmentTypeName,
        date: dto.date ? new Date(dto.date) : null,
        eye: dto.eye as unknown as EyeSide,
        surgeon: dto.surgeon,
        expirationDate: dto.expirationDate ? new Date(dto.expirationDate) : null,
        lot: dto.lot,
        complications: dto.complications,
        notes: dto.notes,
        untreated: dto.untreated,
        missing: dto.missing,
      },
    });
    await this.auditLogsService.createLog(userId, 'treatment', treatment.id, AuditLogAction.CREATE);

    return this.mapTreatmentToDto(treatment);
  }

  async update(id: number, dto: UpdateTreatmentDto, userId: number): Promise<TreatmentResponseDto> {
    const treatment = await this.db.prisma.treatment.findUnique({
      where: { id },
    });

    if (!treatment) {
      throw new NotFoundException(`Treatment with ID ${id} not found`);
    }

    if (!ALLOW_MULTIPLE_TREATMENTS_PER_DAY && (dto.date !== undefined || dto.eye !== undefined)) {
      const targetDate = dto.date !== undefined ? (dto.date ? new Date(dto.date) : null) : treatment.date;
      const targetEye = dto.eye !== undefined ? (dto.eye as unknown as EyeSide) : treatment.eye;

      if (targetDate) {
        const startOfDay = new Date(targetDate);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(targetDate);
        endOfDay.setHours(23, 59, 59, 999);

        const existingTreatment = await this.db.prisma.treatment.findFirst({
          where: {
            patientId: treatment.patientId,
            eye: targetEye,
            date: {
              gte: startOfDay,
              lte: endOfDay,
            },
            id: { not: id },
          },
        });

        if (existingTreatment) {
          throw new BadRequestException(
            `Ci dispiace, esiste già un trattamento per l'occhio ${targetEye} in questa data per questo paziente.`,
          );
        }
      }
    }

    const targetTypeId = dto.typeId !== undefined ? dto.typeId : treatment.typeId;
    const targetUntreated = dto.untreated !== undefined ? dto.untreated : treatment.untreated;
    const targetMissing = dto.missing !== undefined ? dto.missing : treatment.missing;
    const targetDrugId = dto.drugId !== undefined ? dto.drugId : treatment.drugId;
    const targetLot = dto.lot !== undefined ? dto.lot : treatment.lot;
    const targetExpirationDate = dto.expirationDate !== undefined ? dto.expirationDate : treatment.expirationDate;

    if (targetTypeId) {
      const targetTreatmentType = await this.db.prisma.treatmentType.findUnique({ where: { id: targetTypeId } });
      if (targetTreatmentType?.hasDrug && !targetUntreated && !targetMissing) {
        if (!targetDrugId || !targetLot || !targetExpirationDate) {
          throw new BadRequestException('Il farmaco, il lotto e la data di scadenza sono obbligatori per questo tipo di trattamento.');
        }
      }
    }

    // Aggiorna lo snapshot del farmaco se il drugId cambia
    let drugNameUpdate: string | null | undefined = undefined;
    let drugBrandUpdate: string | null | undefined = undefined;
    if (dto.drugId !== undefined) {
      if (dto.drugId !== null) {
        // Nuovo farmaco selezionato: aggiorna lo snapshot
        const drug = await this.db.prisma.drug.findUnique({ where: { id: dto.drugId } });
        if (drug) {
          drugNameUpdate = drug.name;
          drugBrandUpdate = drug.brand ?? null;
        }
      } else {
        // Farmaco rimosso esplicitamente dall'utente: azzera lo snapshot
        drugNameUpdate = null;
        drugBrandUpdate = null;
      }
    }

    // Aggiorna lo snapshot del tipo di trattamento se il typeId cambia
    let treatmentTypeNameUpdate: string | null | undefined = undefined;
    if (dto.typeId !== undefined) {
      if (dto.typeId !== null) {
        // Nuovo tipo di trattamento selezionato: aggiorna lo snapshot
        const treatmentType = await this.db.prisma.treatmentType.findUnique({ where: { id: dto.typeId } });
        if (treatmentType) {
          treatmentTypeNameUpdate = treatmentType.name;
        }
      } else {
        // Tipo di trattamento rimosso esplicitamente dall'utente: azzera lo snapshot
        treatmentTypeNameUpdate = null;
      }
    }

    const updated = await this.db.prisma.treatment.update({
      where: { id },
      data: {
        ...(dto.drugId !== undefined && dto.drugId !== null ? { drug: { connect: { id: dto.drugId } } } : {}),
        ...(dto.drugId === null && treatment.drugId !== null ? { drug: { disconnect: true } } : {}),
        ...(drugNameUpdate !== undefined && { drugName: drugNameUpdate }),
        ...(drugBrandUpdate !== undefined && { drugBrand: drugBrandUpdate }),
        ...(dto.typeId !== undefined && dto.typeId !== null
          ? { treatmentType: { connect: { id: dto.typeId } } }
          : {}),
        ...(treatmentTypeNameUpdate !== undefined && { treatmentTypeName: treatmentTypeNameUpdate }),
        ...(dto.typeId === null && treatment.typeId !== null ? { treatmentType: { disconnect: true } } : {}),
        ...(dto.date !== undefined && { date: dto.date ? new Date(dto.date) : null }),
        ...(dto.eye !== undefined && { eye: dto.eye as unknown as EyeSide }),
        ...(dto.surgeon !== undefined && { surgeon: dto.surgeon }),
        ...(dto.expirationDate !== undefined && {
          expirationDate: dto.expirationDate ? new Date(dto.expirationDate) : null,
        }),
        ...(dto.lot !== undefined && { lot: dto.lot }),
        ...(dto.complications !== undefined && { complications: dto.complications }),
        ...(dto.notes !== undefined && { notes: dto.notes }),
        ...(dto.untreated !== undefined && { untreated: dto.untreated }),
        ...(dto.missing !== undefined && { missing: dto.missing }),
      },
    });
    await this.auditLogsService.createLog(userId, 'treatment', id, AuditLogAction.UPDATE);

    return this.mapTreatmentToDto(updated);
  }

  async remove(id: number, userId: number): Promise<TreatmentResponseDto> {
    const treatment = await this.db.prisma.treatment.findUnique({
      where: { id },
      include: { files: true },
    });

    if (!treatment) {
      throw new NotFoundException(`Treatment with ID ${id} not found`);
    }

    // Delete physical files
    if (treatment.files && treatment.files.length > 0) {
      for (const file of treatment.files) {
        const fullPath = join(process.cwd(), 'storage', file.path);
        await fs.unlink(fullPath).catch((err) => {
          console.error(`Error deleting physical file during treatment deletion: ${fullPath}`, err);
        });
      }
    }

    const deleted = await this.db.prisma.treatment.delete({
      where: { id },
    });
    await this.auditLogsService.createLog(userId, 'treatment', id, AuditLogAction.DELETE);

    return this.mapTreatmentToDto(deleted);
  }

  async findFiles(id: number): Promise<TreatmentFileResponseDto[]> {
    const files = await this.db.prisma.treatmentFile.findMany({
      where: { treatmentId: id },
      orderBy: { filename: 'asc' },
    });

    return files.map(this.mapTreatmentFileToDto);
  }

  async uploadFiles(id: number, files: Express.Multer.File[]): Promise<TreatmentFileResponseDto[]> {
    const treatment = await this.db.prisma.treatment.findUnique({
      where: { id },
    });

    if (!treatment) {
      throw new NotFoundException(`Treatment with ID ${id} not found`);
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('No files provided');
    }

    const savedFiles: TreatmentFileResponseDto[] = [];

    const storagePath = join(process.cwd(), 'storage');
    const imagesPath = join(storagePath, 'images');
    const docsPath = join(storagePath, 'files');

    await fs.mkdir(imagesPath, { recursive: true });
    await fs.mkdir(docsPath, { recursive: true });

    for (const file of files) {
      const isImage = file.mimetype.startsWith('image/');
      const fileType = isImage ? 'image' : 'file';
      const dirPath = isImage ? imagesPath : docsPath;

      // Convention: img_treatment_17077_12799.jpg (img_treatment_ID_TIMESTAMP.ext)
      const ext = file.originalname.split('.').pop() || '';
      const prefix = isImage ? 'img_treatment' : 'file_treatment';
      const timestamp = Date.now() + Math.floor(Math.random() * 1000);
      const filename = `${prefix}_${id}_${timestamp}.${ext}`;
      const filePath = join(dirPath, filename);
      const relativePath = `/${isImage ? 'images' : 'files'}/${filename}`;

      try {
        await fs.writeFile(filePath, file.buffer);

        const dbFile = await this.db.prisma.treatmentFile.create({
          data: {
            treatmentId: id,
            filename: file.originalname,
            path: relativePath,
            type: fileType,
            mimetype: file.mimetype,
            size: file.size,
          },
        });

        savedFiles.push(this.mapTreatmentFileToDto(dbFile));
      } catch (error) {
        console.error(`Failed to save file ${file.originalname}:`, error);
      }
    }

    return savedFiles;
  }

  async removeFile(treatmentId: number, fileId: number): Promise<{ success: boolean }> {
    const file = await this.db.prisma.treatmentFile.findFirst({
      where: { id: fileId, treatmentId },
    });

    if (!file) {
      throw new NotFoundException(`File with ID ${fileId} not found for treatment ${treatmentId}`);
    }

    try {
      const fullPath = join(process.cwd(), 'storage', file.path);
      await fs.unlink(fullPath).catch((err) => {
        console.error(`Error deleting physical file: ${fullPath}`, err);
      });

      await this.db.prisma.treatmentFile.delete({
        where: { id: fileId },
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to remove file', error);
      throw new BadRequestException('Could not remove file');
    }
  }

  private mapTreatmentToDto(treatment: Treatment & { files?: TreatmentFile[]; drug?: Drug | null; treatmentType?: TreatmentType | null }): TreatmentResponseDto {
    // drugDeleted = true se il farmaco era stato associato (drugName presente) ma ora drugId è null
    // typeDeleted = true se il tipo di trattamento era stato associato (treatmentTypeName presente) ma ora typeId è null
    const drugDeleted = !treatment.drugId && !!treatment.drugName;
    const typeDeleted = !treatment.typeId && !!treatment.treatmentTypeName;

    return {
      id: treatment.id,
      patientId: treatment.patientId,
      drugId: treatment.drugId,
      drug: treatment.drug
        ? {
            id: treatment.drug.id,
            name: treatment.drug.name,
            brand: treatment.drug.brand,
            purpose: treatment.drug.purpose,
            dosage: treatment.drug.dosage,
            pharmaceuticalForm: treatment.drug.pharmaceuticalForm,
            activeIngredient: treatment.drug.activeIngredient,
            excipients: treatment.drug.excipients,
            notes: treatment.drug.notes,
            createdAt: treatment.drug.createdAt.toISOString(),
            updatedAt: treatment.drug.updatedAt.toISOString(),
          }
        : undefined,
      drugName: treatment.drugName,
      drugBrand: treatment.drugBrand,
      drugDeleted,
      typeId: treatment.typeId,
      treatmentType: treatment.treatmentType
        ? {
            id: treatment.treatmentType.id,
            name: treatment.treatmentType.name,
            hasDrug: treatment.treatmentType.hasDrug,
            createdAt: treatment.treatmentType.createdAt.toISOString(),
            updatedAt: treatment.treatmentType.updatedAt.toISOString(),
          }
        : undefined,
      treatmentTypeName: treatment.treatmentTypeName,
      typeDeleted,
      date: treatment.date ? treatment.date.toISOString() : null,
      eye: treatment.eye as unknown as EyeSide,
      surgeon: treatment.surgeon,
      expirationDate: treatment.expirationDate ? treatment.expirationDate.toISOString() : null,
      lot: treatment.lot,
      complications: treatment.complications,
      notes: treatment.notes,
      untreated: treatment.untreated,
      missing: treatment.missing,
      createdAt: treatment.createdAt.toISOString(),
      updatedAt: treatment.updatedAt.toISOString(),
      files: treatment.files
        ? treatment.files.map((f) => ({
            id: f.id,
            treatmentId: f.treatmentId,
            filename: f.filename,
            type: f.type,
            mimetype: f.mimetype,
            path: f.path,
            size: f.size,
            createdAt: f.createdAt.toISOString(),
            updatedAt: f.updatedAt.toISOString(),
          }))
        : undefined,
    };
  }

  private mapTreatmentFileToDto(file: TreatmentFile): TreatmentFileResponseDto {
    return {
      id: file.id,
      treatmentId: file.treatmentId,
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
