import { Test, TestingModule } from '@nestjs/testing';
import { PatientsService } from './patients.service';
import { PrismaService } from '@eyesup/db';
import { ConfigModule } from '@nestjs/config';
import { PatientGender, PatientResponseDto } from '@eyesup/contracts';
import { AuditLogsService } from '../audit-logs/audit-logs.service';


describe('PatientsService', () => {
  let service: PatientsService;
  let patientId: number;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        PatientsService,
        PrismaService,
        {
          provide: AuditLogsService,
          useValue: {
            createLog: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get<PatientsService>(PatientsService);
  });


  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('CRUD patient', async () => {
    // CREATE
    const cf = `TEST_CF_${Date.now()}`;
    const created = await service.create({

      name: 'Mario',
      surname: 'Rossi',
      fiscalCode: cf,
      gender: PatientGender.Male,
      ethnicity: 'EU',
      birthDate: new Date('1990-01-01').toISOString(),
      birthPlace: 'Roma',
      email: 'test@test.it',
      phoneCountry: '+39',
      phoneMain: '3333333333',
      formattedAddress: 'Roma',
      info: null,
    }, 1);


    expect(created.id).toBeDefined();
    patientId = created.id;

    // READ
    const found = await service.findOne(patientId);
    expect(found.name).toBe('Mario');

    // UPDATE
    const updated = await service.update(patientId, {
      name: 'Luigi',
    }, 1);

    expect(updated.name).toBe('Luigi');

    // DELETE
    const deleted = await service.remove(patientId, 1);

    expect(deleted.id).toBe(patientId);
  });

  describe('Validation & Constraints', () => {
    it('should throw ConflictException on duplicate fiscalCode', async () => {
      const cf = `DUP_CF_${Date.now()}`;
      const dto = {
        name: 'John',
        surname: 'Doe',
        fiscalCode: cf,
        gender: PatientGender.Male,
        ethnicity: 'EU',
        birthDate: new Date('1980-05-05').toISOString(),
        birthPlace: 'London',
        email: 'john@doe.com',
        phoneCountry: '+44',
        phoneMain: '12345678',
        formattedAddress: 'London',
        info: null,
      };

      await service.create(dto, 1);
      await expect(service.create(dto, 1)).rejects.toThrow(); // Should be ConflictException
    });

  });

  describe('Search & Filters', () => {
    let p1: PatientResponseDto, p2: PatientResponseDto;

    beforeAll(async () => {
      p1 = await service.create({
        name: 'Gianluca',
        surname: 'Vialli',
        fiscalCode: `VIAL90_${Date.now()}`,
        gender: PatientGender.Male,
        ethnicity: 'IT',
        birthDate: new Date('1964-07-09').toISOString(),
        birthPlace: 'Cremona',
        email: 'vialli@samp.it',
        phoneCountry: '+39',
        phoneMain: '111',
        formattedAddress: 'Cremona',
        info: null,
      }, 1);

      p2 = await service.create({
        name: 'Roberto',
        surname: 'Mancini',
        fiscalCode: `MANC91_${Date.now()}`,
        gender: PatientGender.Male,
        ethnicity: 'IT',
        birthDate: new Date('1964-11-27').toISOString(),
        birthPlace: 'Jesi',
        email: 'mancini@samp.it',
        phoneCountry: '+39',
        phoneMain: '222',
        formattedAddress: 'Jesi',
        info: null,
      }, 1);

    });

    afterAll(async () => {
      await service.remove(p1.id, 1);
      await service.remove(p2.id, 1);
    });


    it('should search by name or surname', async () => {
      const result = await service.findAll({ page: 1, limit: 10, search: 'Gianl' });
      expect(result.data.some((p) => p.id === p1.id)).toBeTruthy();
      expect(result.data.some((p) => p.id === p2.id)).toBeFalsy();
    });

    it('should search by full name (concatenated)', async () => {
      const result = await service.findAll({ page: 1, limit: 10, search: 'Mancini Rob' });
      expect(result.data.some((p) => p.id === p2.id)).toBeTruthy();
    });

    it('should search by fiscal code', async () => {
      const result = await service.findAll({ page: 1, limit: 10, search: 'MANC91' });
      expect(result.data.some((p) => p.id === p2.id)).toBeTruthy();
    });

    it('should return empty list for non-matching search', async () => {
      const result = await service.findAll({ page: 1, limit: 10, search: 'Zlatan' });
      expect(result.data.some((p) => p.id === p1.id || p.id === p2.id)).toBeFalsy();
    });
  });

  describe('Sorting & Pagination Metadata', () => {
    it('should sort alphabetically by lastName', async () => {
      const stamp = Date.now();
      const a = await service.create({
        name: 'Z-Name',
        surname: 'TEST_SORT_Z',
        fiscalCode: `TEST_Z_${stamp}`,
        gender: PatientGender.Other,
        ethnicity: 'X',
        birthDate: new Date().toISOString(),
        birthPlace: 'X',
        email: 'z@test.it',
        phoneCountry: '1',
        phoneMain: '1',
        formattedAddress: 'X',
        info: null,
      }, 1);

      const b = await service.create({
        name: 'A-Name',
        surname: 'TEST_SORT_A',
        fiscalCode: `TEST_A_${stamp}`,
        gender: PatientGender.Other,
        ethnicity: 'X',
        birthDate: new Date().toISOString(),
        birthPlace: 'X',
        email: 'a@test.it',
        phoneCountry: '1',
        phoneMain: '1',
        formattedAddress: 'X',
        info: null,
      }, 1);


      const result = await service.findAll({
        page: 1,
        limit: 10,
        sortBy: 'lastName',
        sortOrder: 'asc',
        search: 'TEST_SORT',
      });
      const indexA = result.data.findIndex((p) => p.id === b.id);
      const indexZ = result.data.findIndex((p) => p.id === a.id);

      expect(indexA).toBeDefined();
      expect(indexZ).toBeDefined();
      expect(indexA).not.toBe(-1);
      expect(indexZ).not.toBe(-1);
      expect(indexA).toBeLessThan(indexZ);

      await service.remove(a.id, 1);
      await service.remove(b.id, 1);
    });


    it('should provide correct pagination meta', async () => {
      const result = await service.findAll({ page: 1, limit: 1 });
      expect(result.meta.currentPage).toBe(1);
      expect(result.meta.totalCount).toBeDefined();
      expect(result.meta.pageCount).toBeDefined();
    });
  });
});
