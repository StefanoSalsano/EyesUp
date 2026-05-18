import { Test, TestingModule } from '@nestjs/testing';
import { DiagnosticActivitiesService } from './diagnostic-activities.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { EyeSide } from '@eyesup/contracts';
import { NotFoundException } from '@nestjs/common';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

describe('DiagnosticActivitiesService', () => {
  let service: DiagnosticActivitiesService;
  let db: PrismaService;
  let patientId: number;
  let typeId: number;
  const userId = 1;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        DiagnosticActivitiesService,
        PrismaService,
        {
          provide: AuditLogsService,
          useValue: {
            createLog: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<DiagnosticActivitiesService>(DiagnosticActivitiesService);
    db = module.get<PrismaService>(PrismaService);

    const patient = await db.prisma.patient.create({
      data: {
        name: 'Test',
        surname: 'Diagnostic',
        fiscalCode: `DIAG_${Date.now()}`,
        gender: 'male',
        ethnicity: 'caucasian',
        birthDate: new Date('1980-01-01'),
        birthPlace: 'Milano',
        email: 'diagnostic@test.com',
        phoneCountry: '+39',
        phoneMain: '1234567890',
        formattedAddress: 'Milano',
      },
    });
    patientId = patient.id;

    let diagnosticType = await db.prisma.diagnosticType.findFirst();
    if (!diagnosticType) {
      diagnosticType = await db.prisma.diagnosticType.create({
        data: { name: 'Test Diagnostic Type' },
      });
    }
    typeId = diagnosticType.id;
  });

  afterAll(async () => {
    await db.prisma.patient.delete({ where: { id: patientId } }).catch(() => { /* empty */ });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('CRUD diagnostic activity', async () => {
    // CREATE
    const created = await service.create(
      {
        patientId,
        typeId,
        date: new Date().toISOString(),
        eye: EyeSide.LEFT,
        operator: 'Dr. House',
        report: 'Initial report',
      },
      userId,
    );

    expect(created.id).toBeDefined();
    expect(created.patientId).toBe(patientId);
    expect(created.typeId).toBe(typeId);
    const activityId = created.id;

    // READ
    const found = await service.findOne(activityId);
    expect(found.operator).toBe('Dr. House');
    expect(found.report).toBe('Initial report');

    // UPDATE
    const updated = await service.update(
      activityId,
      {
        operator: 'Dr. Strange',
        report: 'Updated report',
      },
      userId,
    );
    expect(updated.operator).toBe('Dr. Strange');
    expect(updated.report).toBe('Updated report');

    // LIST
    const list = await service.findAll({ patientId });
    expect(list.data.length).toBeGreaterThan(0);
    expect(list.data.some((a) => a.id === activityId)).toBeTruthy();

    // DELETE
    const deleted = await service.remove(activityId, userId);
    expect(deleted.id).toBe(activityId);

    // Verify it is deleted
    await expect(service.findOne(activityId)).rejects.toThrow(NotFoundException);
  });

  describe('Validation & Errors', () => {
    it('should throw NotFoundException on non-existent patient', async () => {
      await expect(
        service.create(
          {
            patientId: 999999,
            typeId,
            eye: EyeSide.RIGHT,
          },
          userId,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException on updating non-existent activity', async () => {
      await expect(
        service.update(999999, { operator: 'Nobody' }, userId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException on deleting non-existent activity', async () => {
      await expect(service.remove(999999, userId)).rejects.toThrow(NotFoundException);
    });
  });
});
