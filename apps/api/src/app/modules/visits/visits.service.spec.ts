import { Test, TestingModule } from '@nestjs/testing';
import { VisitsService } from './visits.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { VisitStatus } from '@eyesup/contracts';
import { ItemsService } from '../items/items.service';
import { ItemsTreeService } from '../items/items-tree.service';
import { ItemsPersistenceService } from '../items/items-persistence.service';
import { ItemsReorderService } from '../items/items-reorder.service';
import { ItemsVersioningService } from '../items/items-versioning.service';
import { NotFoundException } from '@nestjs/common';
import { CreateVisitDto } from './dto/create-visit.dto';
import * as fs from 'fs/promises';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

jest.mock('fs/promises', () => ({
  unlink: jest.fn(),
  mkdir: jest.fn(),
  writeFile: jest.fn(),
}));

describe('VisitsService', () => {
  let service: VisitsService;
  let itemsService: ItemsService;
  let prisma: PrismaService;

  let commonPatientId: number;
  let commonTemplateVersionId: number;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        VisitsService,
        PrismaService,
        ItemsService,
        ItemsTreeService,
        ItemsPersistenceService,
        ItemsReorderService,
        ItemsVersioningService,
        {
          provide: AuditLogsService,
          useValue: {
            createLog: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<VisitsService>(VisitsService);
    itemsService = module.get<ItemsService>(ItemsService);
    prisma = module.get<PrismaService>(PrismaService);

    // Common Setup: One Patient and one TemplateVersion for all tests
    const patient = await prisma.prisma.patient.create({
      data: {
        name: 'Shared',
        surname: 'Patient',
        fiscalCode: `SHARED_${Date.now()}`,
        gender: 'M',
        ethnicity: 'EU',
        birthDate: new Date('1980-01-01'),
        birthPlace: 'Roma',
      },
    });
    commonPatientId = patient.id;

    const template = await prisma.prisma.templateVersion.create({
      data: { name: `SharedTemplate_${Date.now()}` },
    });
    commonTemplateVersionId = template.id;

    await prisma.prisma.itemDef.create({
      data: {
        templateVersionId: commonTemplateVersionId,
        type: 'text',
        label: 'Shared Item',
        code: `SHARED_ITEM_${Date.now()}`,
        seq: 1,
      },
    });
  });

  afterAll(async () => {
    // Cleanup in correct order: Visits (if any left) -> Patient & Template
    if (commonPatientId) {
      await prisma.prisma.clinicalValue.deleteMany({ where: { patientId: commonPatientId } });
      await prisma.prisma.visit.deleteMany({ where: { patientId: commonPatientId } });
      await prisma.prisma.patient.delete({ where: { id: commonPatientId } }).catch(() => {
        /* ignore if already deleted */
      });
    }
    if (commonTemplateVersionId) {
      await prisma.prisma.valueDef.deleteMany({
        where: { itemDef: { templateVersionId: commonTemplateVersionId } },
      });
      await prisma.prisma.itemDef.deleteMany({ where: { templateVersionId: commonTemplateVersionId } });
      await prisma.prisma.templateVersion.delete({ where: { id: commonTemplateVersionId } }).catch(() => {
        /* ignore if already deleted */
      });
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('CRUD Operations', () => {
    let visitId: number;

    it('should create a visit with latest template', async () => {
      const dto: CreateVisitDto = {
        patientId: commonPatientId,
        date: new Date().toISOString(),
        status: VisitStatus.DRAFT,
      };
      const result = await service.create(dto);
      expect(result.id).toBeDefined();
      expect(result.patientId).toBe(commonPatientId);
      expect(result.templateVersionId).toBe(commonTemplateVersionId);
      visitId = result.id;
    });

    it('should find a visit by ID with details', async () => {
      const result = await service.findOne(visitId);
      expect(result.visit.id).toBe(visitId);
      expect(result.template).toBeDefined();
      expect(result.template.templateVersionId).toBe(commonTemplateVersionId);
    });

    it('should find all visits for a patient', async () => {
      const result = await service.findAll({ patientId: commonPatientId, page: 1, limit: 10 });
      expect(result.data.some((v) => v.id === visitId)).toBeTruthy();
      expect(result.meta.totalCount).toBeGreaterThanOrEqual(1);
    });

    it('should find files for a visit (empty list)', async () => {
      const result = await service.findFiles(visitId);
      expect(Array.isArray(result)).toBeTruthy();
    });

    it('should update a visit', async () => {
      const updatedDate = new Date('2026-01-01').toISOString();
      const result = await service.update(visitId, {
        date: updatedDate,
        status: VisitStatus.CLOSED,
      });
      expect(result.status).toBe(VisitStatus.CLOSED);
      expect(new Date(result.date).getFullYear()).toBe(2026);
    });

    it('should remove a visit and its files', async () => {
      await prisma.prisma.visitFile.create({
        data: {
          visitId: visitId,
          filename: 'test.jpg',
          path: '/images/test.jpg',
          type: 'image',
        },
      });
      
      const unlinkMock = fs.unlink as jest.Mock;
      unlinkMock.mockResolvedValue(undefined);

      const result = await service.remove(visitId);
      expect(result.id).toBe(visitId);
      await expect(service.findOne(visitId)).rejects.toThrow(NotFoundException);
      expect(unlinkMock).toHaveBeenCalled();
      unlinkMock.mockClear();
    });
  });

  describe('Business Logic: Immutability & Versioning', () => {
    it('should NOT change visit templateVersionId when item is updated (due to forking)', async () => {
      // 1. Create a visit
      const visit = await service.create({
        patientId: commonPatientId,
        date: new Date().toISOString(),
        status: VisitStatus.DRAFT,
      });

      const originalVersionId = visit.templateVersionId;

      // 2. Modify an item in the template - this triggers a fork in itemsService.update
      const item = await prisma.prisma.itemDef.findFirst({
        where: { templateVersionId: originalVersionId },
      });

      if (!item) throw new Error('Test item not found');

      await itemsService.update(item.id, { label: 'Forked Label' });

      // 3. Verify the visit STILL points to the original version
      const refreshedVisit = await prisma.prisma.visit.findUnique({ where: { id: visit.id } });
      expect(refreshedVisit?.templateVersionId).toBe(originalVersionId);

      // 4. Verify that a NEW template version exists
      const latest = await service.getLatestTemplateVersion();
      expect(latest.id).not.toBe(originalVersionId);

      // Cleanup visit
      await service.remove(visit.id);
    });
  });
});
