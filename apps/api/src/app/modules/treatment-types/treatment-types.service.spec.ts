import { Test, TestingModule } from '@nestjs/testing';
import { TreatmentTypesService } from './treatment-types.service';
import { PrismaService } from '@eyesup/db';
import { NotFoundException } from '@nestjs/common';
import { CreateTreatmentTypeDto } from './dto/create-treatment-type.dto';
import { UpdateTreatmentTypeDto } from './dto/update-treatment-type.dto';

const mockDate = new Date();

const mockTreatmentType = {
  id: 1,
  name: 'IVT',
  hasDrug: true,
  createdAt: mockDate,
  updatedAt: mockDate,
};

describe('TreatmentTypesService', () => {
  let service: TreatmentTypesService;
  let treatmentTypeModel: {
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    paginate: jest.Mock;
    withPages: jest.Mock;
  };

  beforeEach(async () => {
    const mockModel = {
      create: jest.fn().mockResolvedValue(mockTreatmentType),
      findUnique: jest.fn().mockResolvedValue(mockTreatmentType),
      update: jest.fn().mockResolvedValue({ ...mockTreatmentType, name: 'Nuovo Nome' }),
      delete: jest.fn().mockResolvedValue(mockTreatmentType),
      paginate: jest.fn().mockReturnThis(),
      withPages: jest.fn().mockResolvedValue({
        data: [mockTreatmentType],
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
        TreatmentTypesService,
        {
          provide: PrismaService,
          useValue: {
            prisma: {
              treatmentType: mockModel,
            },
          },
        },
      ],
    }).compile();

    service = module.get<TreatmentTypesService>(TreatmentTypesService);
    treatmentTypeModel = mockModel;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should properly create a treatment type', async () => {
      const createDto: CreateTreatmentTypeDto = {
        name: 'IVT',
        hasDrug: true,
      };

      const result = await service.create(createDto);

      expect(treatmentTypeModel.create).toHaveBeenCalledWith({ data: createDto });
      expect(result.id).toEqual(mockTreatmentType.id);
      expect(result.name).toEqual(mockTreatmentType.name);
      expect(result.hasDrug).toEqual(mockTreatmentType.hasDrug);
      expect(result.createdAt).toEqual(mockDate.toISOString());
    });
  });

  describe('findAll', () => {
    it('should return paginated treatment types without search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1 });

      expect(treatmentTypeModel.paginate).toHaveBeenCalledWith({
        where: {},
        orderBy: { updatedAt: 'desc' },
      });
      expect(treatmentTypeModel.withPages).toHaveBeenCalledWith({
        limit: 10,
        page: 1,
        includePageCount: true,
      });

      expect(result.data).toHaveLength(1);
      expect(result.meta.totalCount).toBe(1);
    });

    it('should return paginated treatment types with search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1, search: 'IVT' });

      expect(treatmentTypeModel.paginate).toHaveBeenCalledWith({
        where: {
          name: { contains: 'IVT', mode: 'insensitive' },
        },
        orderBy: { updatedAt: 'desc' },
      });

      expect(result.data).toHaveLength(1);
    });

    it('should return empty pagination if no treatment types found', async () => {
      treatmentTypeModel.withPages.mockResolvedValueOnce({
        data: [],
        meta: { totalCount: 0, pageCount: 0, currentPage: 1, perPage: 10 },
      });

      const result = await service.findAll({ limit: 10, page: 1 });
      expect(result.data).toHaveLength(0);
      expect(result.meta.totalCount).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a treatment type if found', async () => {
      const result = await service.findOne(1);

      expect(treatmentTypeModel.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockTreatmentType.id);
      expect(result.name).toEqual(mockTreatmentType.name);
      expect(result.hasDrug).toEqual(mockTreatmentType.hasDrug);
    });

    it('should throw NotFoundException if treatment type is not found', async () => {
      treatmentTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(999)).rejects.toThrow('Treatment Type with ID 999 not found');
    });
  });

  describe('update', () => {
    it('should update a treatment type', async () => {
      const updateDto: UpdateTreatmentTypeDto = { name: 'Nuovo Nome' };

      const result = await service.update(1, updateDto);

      expect(treatmentTypeModel.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
      expect(result.name).toEqual('Nuovo Nome');
    });
      
    it('should throw NotFoundException if treatment type to update is not found', async () => {
      treatmentTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Test' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a treatment type', async () => {
      const result = await service.remove(1);

      expect(treatmentTypeModel.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockTreatmentType.id);
    });

    it('should throw NotFoundException if treatment type to remove is not found', async () => {
      treatmentTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
