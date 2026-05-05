import { Test, TestingModule } from '@nestjs/testing';
import { TreatmentsService } from './treatments.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { EyeSide } from '@eyesup/contracts';
import { NotFoundException } from '@nestjs/common';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

describe('TreatmentsService', () => {
  let service: TreatmentsService;
  let db: PrismaService;
  let patientId: number;
  let typeId: number;
  let drugId: number;
  const userId = 1;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        TreatmentsService,
        PrismaService,
        {
          provide: AuditLogsService,
          useValue: {
            createLog: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<TreatmentsService>(TreatmentsService);
    db = module.get<PrismaService>(PrismaService);

    const patient = await db.prisma.patient.create({
      data: {
        name: 'Test',
        surname: 'Treatment',
        fiscalCode: `TRT_${Date.now()}`,
        gender: 'male',
        ethnicity: 'caucasian',
        birthDate: new Date('1980-01-01'),
        birthPlace: 'Milano',
        email: 'treatment@test.com',
        phoneCountry: '+39',
        phoneMain: '1234567890',
        formattedAddress: 'Milano',
      },
    });
    patientId = patient.id;

    let treatmentType = await db.prisma.treatmentType.findFirst({
      where: { hasDrug: true },
    });
    if (!treatmentType) {
      treatmentType = await db.prisma.treatmentType.create({
        data: { name: 'Test Type', hasDrug: true },
      });
    }
    typeId = treatmentType.id;

    let drug = await db.prisma.drug.findFirst();
    if (!drug) {
      drug = await db.prisma.drug.create({
        data: { name: 'Test Drug', brand: 'Test Brand' },
      });
    }
    drugId = drug.id;
  });

  afterAll(async () => {
    // Delete the dummy patient
    await db.prisma.patient.delete({ where: { id: patientId } }).catch(() => { /* empty */ });
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('CRUD treatment', async () => {
    // CREATE
    const created = await service.create({
      patientId,
      typeId,
      drugId,
      lot: 'LOT123',
      expirationDate: new Date(Date.now() + 100000000).toISOString(),
      date: new Date().toISOString(),
      eye: EyeSide.LEFT,
      surgeon: 'Dr. House',
      notes: 'Initial notes',
    }, userId);

    expect(created.id).toBeDefined();
    expect(created.typeId).toBe(typeId);
    const treatmentId = created.id;

    // READ
    const found = await service.findOne(treatmentId);
    expect(found.surgeon).toBe('Dr. House');

    // UPDATE
    const updated = await service.update(treatmentId, {
      surgeon: 'Dr. Strange',
      notes: 'Updated notes',
    }, userId);
    expect(updated.surgeon).toBe('Dr. Strange');
    expect(updated.notes).toBe('Updated notes');


    // LIST
    const list = await service.findAll({ patientId });
    expect(list.data.length).toBeGreaterThan(0);
    expect(list.data.some((t) => t.id === treatmentId)).toBeTruthy();

    // DELETE
    const deleted = await service.remove(treatmentId, userId);
    expect(deleted.id).toBe(treatmentId);

    // Verify it is deleted
    await expect(service.findOne(treatmentId)).rejects.toThrow(NotFoundException);
  });

  describe('Validation & Errors', () => {
    it('should throw NotFoundException on non-existent patient', async () => {
      const invalidDto = {
        patientId: 999999,
        typeId,
        eye: EyeSide.RIGHT,
      };
      await expect(service.create(invalidDto, userId)).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException on updating non-existent treatment', async () => {
      const invalidUpdate = {
        surgeon: 'Nobody',
      };
      await expect(service.update(999999, invalidUpdate, userId)).rejects.toThrow(NotFoundException);
    });
  });
});
