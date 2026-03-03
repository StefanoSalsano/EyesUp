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

describe('VisitsService', () => {
  let service: VisitsService;
  let itemsService: ItemsService;
  let prisma: PrismaService;

  let testPatientId: number;
  let testVisitId: number;
  let testTemplateVersionId: number;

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
      ],
    }).compile();

    service = module.get<VisitsService>(VisitsService);
    itemsService = module.get<ItemsService>(ItemsService);
    prisma = module.get<PrismaService>(PrismaService);

    // Setup: Create a Patient and a TemplateVersion for testing
    const patient = await prisma.prisma.patient.create({
      data: {
        name: 'Test',
        surname: 'VisitsUser',
        fiscalCode: `TEST_VISIT_${Date.now()}`,
        gender: 'M',
        ethnicity: 'EU',
        birthDate: new Date('1980-01-01'),
        birthPlace: 'Roma',
      },
    });
    testPatientId = patient.id;

    const template = await prisma.prisma.templateVersion.create({
      data: {
        name: `TestTemplate_${Date.now()}`,
      },
    });
    testTemplateVersionId = template.id;

    // Add a basic item to the template so we can test modification/snapshot later
    await prisma.prisma.itemDef.create({
      data: {
        templateVersionId: testTemplateVersionId,
        type: 'text',
        label: 'Test Item',
        code: 'TEST_ITEM_1',
        seq: 1,
      },
    });
  });

  afterAll(async () => {
    // Cleanup: Delete the created test patient (cascade deletes visits)
    try {
      if (testPatientId) {
        await prisma.prisma.patient.delete({ where: { id: testPatientId } });
      }
    } catch (e) {
      console.warn('Patient already deleted or not found during cleanup', e);
    }
    // Delete the template (cascade deletes item defs)
    try {
      if (testTemplateVersionId) {
        await prisma.prisma.templateVersion.deleteMany({
          where: { name: { startsWith: 'TestTemplate_' } },
        });
      }
    } catch (e) {
      console.error(e);
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
    expect(itemsService).toBeDefined();
  });

  describe('Visits CRUD and Immutability', () => {
    it('should create, find, update and test immutability for visits', async () => {
      // 1. Setup Patient
      const patient = await prisma.prisma.patient.create({
        data: {
          name: 'Test',
          surname: 'VisitsUser',
          fiscalCode: `TEST_VISIT_${Date.now()}`,
          gender: 'M',
          ethnicity: 'EU',
          birthDate: new Date('1980-01-01'),
          birthPlace: 'Roma',
        },
      });
      testPatientId = patient.id;

      // 2. Setup Template
      const template = await prisma.prisma.templateVersion.create({
        data: { name: `TestTemplate_${Date.now()}` },
      });
      testTemplateVersionId = template.id;

      const item = await prisma.prisma.itemDef.create({
        data: {
          templateVersionId: testTemplateVersionId,
          type: 'text',
          label: 'Test Item',
          code: `TEST_ITEM_${Date.now()}`,
          seq: 1,
        },
      });

      // 3. Test Create Visit
      const dto: CreateVisitDto = {
        patientId: testPatientId,
        date: new Date().toISOString(),
        status: VisitStatus.DRAFT,
      };
      const visit = await service.create(dto);
      expect(visit.id).toBeDefined();
      expect(visit.patientId).toBe(testPatientId);
      expect(visit.status).toBe(VisitStatus.DRAFT);
      expect(visit.templateVersionId).toBeDefined();
      testVisitId = visit.id;

      // 4. Test missing patient
      await expect(service.create({ ...dto, patientId: -999 })).rejects.toThrow(NotFoundException);

      // 5. Test Find All
      const allVisits = await service.findAll({ patientId: testPatientId, page: 1, limit: 10 });
      expect(allVisits.data.length).toBeGreaterThan(0);
      expect(allVisits.meta.totalCount).toBeGreaterThanOrEqual(1);

      // 6. Test Find One
      const visitDetails = await service.findOne(testVisitId);
      expect(visitDetails.visit.id).toBe(testVisitId);
      expect(visitDetails.template).toBeDefined();

      // 7. Test Update
      const updatedDate = new Date('2025-01-01').toISOString();
      const updated = await service.update(testVisitId, {
        date: updatedDate,
        status: VisitStatus.CLOSED,
      });
      expect(updated.status).toBe(VisitStatus.CLOSED);

      const dbVisit = await prisma.prisma.visit.findUnique({ where: { id: testVisitId } });
      const originalVersionId = dbVisit?.templateVersionId;

      // 8. Test Template Immutability
      await itemsService.update(item.id, { label: 'Updated Label' });
      const dbVisitAfter = await prisma.prisma.visit.findUnique({ where: { id: testVisitId } });
      expect(dbVisitAfter?.templateVersionId).toBe(originalVersionId);

      const latestTemplate = await prisma.prisma.templateVersion.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      expect(latestTemplate?.id).not.toBe(originalVersionId);

      // 9. Test Latest Template Version
      const latest = await service.getLatestTemplateVersion();
      expect(latest.id).toBeDefined();
    });
  });
});
