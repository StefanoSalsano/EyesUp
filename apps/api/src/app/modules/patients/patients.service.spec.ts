import { Test, TestingModule } from '@nestjs/testing';
import { PatientsService } from './patients.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { PatientGender } from '@eyesup/contracts';
import { ItemsService } from '../items/items.service';

describe('PatientsService', () => {
  let service: PatientsService;
  let patientId: number;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [PatientsService, PrismaService, ItemsService],
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('CRUD patient', async () => {
    // CREATE
    const created = await service.create({
      name: 'Mario',
      surname: 'Rossi',
      fiscalCode: 'TEST_CF_001',
      gender: PatientGender.Male,
      ethnicity: 'EU',
      birthDate: new Date('1990-01-01').toISOString(),
      birthPlace: 'Roma',
      email: 'test@test.it',
      phoneCountry: '+39',
      phoneMain: '3333333333',
      formattedAddress: 'Roma',
      info: null,
    });

    expect(created.id).toBeDefined();
    patientId = created.id;

    // READ
    const found = await service.findOne(patientId);
    expect(found.name).toBe('Mario');

    // UPDATE
    const updated = await service.update(patientId, {
      name: 'Luigi',
    });
    expect(updated.name).toBe('Luigi');

    // DELETE
    const deleted = await service.remove(patientId);
    expect(deleted.id).toBe(patientId);
  });
});
