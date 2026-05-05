import { Test, TestingModule } from '@nestjs/testing';
import { DrugsService } from './drugs.service';
import { PrismaService } from '@eyesup/db';
import { NotFoundException } from '@nestjs/common';
import { CreateDrugDto } from './dto/create-drug.dto';
import { UpdateDrugDto } from './dto/update-drug.dto';

const mockDate = new Date();

const mockDrug = {
  id: 1,
  name: 'TestFarmaco',
  brand: 'TestBrand',
  purpose: 'Test purpose',
  dosage: '1 compressa al giorno',
  pharmaceuticalForm: 'Compressa',
  activeIngredient: 'Paracetamolo',
  excipients: 'Cellulosa microcristallina',
  notes: 'Solo per test',
  createdAt: mockDate,
  updatedAt: mockDate,
};

describe('DrugsService', () => {
  let service: DrugsService;
  let drugModel: {
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    paginate: jest.Mock;
    withPages: jest.Mock;
  };

  beforeEach(async () => {
    const mockDrugModel = {
      create: jest.fn().mockResolvedValue(mockDrug),
      findUnique: jest.fn().mockResolvedValue(mockDrug),
      update: jest.fn().mockResolvedValue({ ...mockDrug, brand: 'NuovaBrand' }),
      delete: jest.fn().mockResolvedValue(mockDrug),
      paginate: jest.fn().mockReturnThis(),
      withPages: jest.fn().mockResolvedValue({
        data: [mockDrug],
        meta: {
          totalCount: 1,
          pageCount: 1,
          currentPage: 1,
          perPage: 10,
        },
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DrugsService,
        {
          provide: PrismaService,
          useValue: {
            prisma: {
              drug: mockDrugModel,
              treatment: {
                updateMany: jest.fn().mockResolvedValue({ count: 0 }),
              },
            },
          },
        },
      ],
    }).compile();

    service = module.get<DrugsService>(DrugsService);
    drugModel = mockDrugModel;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should properly create a drug', async () => {
      const createDto: CreateDrugDto = {
        name: 'TestFarmaco',
        brand: 'TestBrand',
        purpose: 'Test purpose',
        dosage: '1 compressa al giorno',
        pharmaceuticalForm: 'Compressa',
        activeIngredient: 'Paracetamolo',
        excipients: 'Cellulosa microcristallina',
        notes: 'Solo per test',
      };

      const result = await service.create(createDto);

      expect(drugModel.create).toHaveBeenCalledWith({ data: createDto });
      expect(result.id).toEqual(mockDrug.id);
      expect(result.name).toEqual(mockDrug.name);
      expect(result.createdAt).toEqual(mockDate.toISOString());
    });
  });

  describe('findAll', () => {
    it('should return paginated drugs without search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1 });

      expect(drugModel.paginate).toHaveBeenCalledWith({
        where: {},
        orderBy: { name: 'asc' },
      });
      expect(drugModel.withPages).toHaveBeenCalledWith({
        limit: 10,
        page: 1,
        includePageCount: true,
      });

      expect(result.data).toHaveLength(1);
      expect(result.meta.totalCount).toBe(1);
    });

    it('should return paginated drugs with search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1, search: 'Para' });

      expect(drugModel.paginate).toHaveBeenCalledWith({
        where: {
          OR: [
            { name: { contains: 'Para', mode: 'insensitive' } },
            { brand: { contains: 'Para', mode: 'insensitive' } },
            { activeIngredient: { contains: 'Para', mode: 'insensitive' } },
          ],
        },
        orderBy: { name: 'asc' },
      });

      expect(result.data).toHaveLength(1);
    });

    it('should return empty pagination if no drugs found', async () => {
      drugModel.withPages.mockResolvedValueOnce({
        data: [],
        meta: { totalCount: 0, pageCount: 0, currentPage: 1, perPage: 10 },
      });

      const result = await service.findAll({ limit: 10, page: 1 });
      expect(result.data).toHaveLength(0);
      expect(result.meta.totalCount).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a drug if found', async () => {
      const result = await service.findOne(1);

      expect(drugModel.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockDrug.id);
      expect(result.brand).toEqual(mockDrug.brand);
      expect(result.activeIngredient).toEqual(mockDrug.activeIngredient);
    });

    it('should throw NotFoundException if drug is not found', async () => {
      drugModel.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(999)).rejects.toThrow('Farmaco con id 999 non trovato');
    });
  });

  describe('update', () => {
    it('should update a drug', async () => {
      const updateDto: UpdateDrugDto = { brand: 'NuovaBrand' };

      const result = await service.update(1, updateDto);

      expect(drugModel.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
      expect(result.brand).toEqual('NuovaBrand');
    });

    it('should allow clearing a field with null', async () => {
      const updateDto: UpdateDrugDto = { brand: null };
      drugModel.update.mockResolvedValueOnce({ ...mockDrug, brand: null });

      const result = await service.update(1, updateDto);

      expect(drugModel.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
      expect(result.brand).toBeNull();
    });
  });

  describe('remove', () => {
    it('should delete a drug', async () => {
      const result = await service.remove(1);

      expect(drugModel.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockDrug.id);
    });
  });
});
