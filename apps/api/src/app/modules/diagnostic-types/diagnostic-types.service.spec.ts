import { Test, TestingModule } from '@nestjs/testing';
import { DiagnosticTypesService } from './diagnostic-types.service';
import { PrismaService } from '@eyesup/db';
import { NotFoundException } from '@nestjs/common';
import { CreateDiagnosticTypeDto } from './dto/create-diagnostic-type.dto';
import { UpdateDiagnosticTypeDto } from './dto/update-diagnostic-type.dto';

const mockDate = new Date();

const mockDiagnosticType = {
  id: 1,
  name: 'Tonometria',
  createdAt: mockDate,
  updatedAt: mockDate,
};

describe('DiagnosticTypesService', () => {
  let service: DiagnosticTypesService;
  let diagnosticTypeModel: {
    create: jest.Mock;
    findUnique: jest.Mock;
    update: jest.Mock;
    delete: jest.Mock;
    paginate: jest.Mock;
    withPages: jest.Mock;
  };

  beforeEach(async () => {
    const mockModel = {
      create: jest.fn().mockResolvedValue(mockDiagnosticType),
      findUnique: jest.fn().mockResolvedValue(mockDiagnosticType),
      update: jest.fn().mockResolvedValue({ ...mockDiagnosticType, name: 'Nuovo Nome' }),
      delete: jest.fn().mockResolvedValue(mockDiagnosticType),
      paginate: jest.fn().mockReturnThis(),
      withPages: jest.fn().mockResolvedValue({
        data: [mockDiagnosticType],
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
        DiagnosticTypesService,
        {
          provide: PrismaService,
          useValue: {
            prisma: {
              diagnosticType: mockModel,
            },
          },
        },
      ],
    }).compile();

    service = module.get<DiagnosticTypesService>(DiagnosticTypesService);
    diagnosticTypeModel = mockModel;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should properly create a diagnostic type', async () => {
      const createDto: CreateDiagnosticTypeDto = {
        name: 'Tonometria',
      };

      const result = await service.create(createDto);

      expect(diagnosticTypeModel.create).toHaveBeenCalledWith({ data: createDto });
      expect(result.id).toEqual(mockDiagnosticType.id);
      expect(result.name).toEqual(mockDiagnosticType.name);
      expect(result.createdAt).toEqual(mockDate.toISOString());
    });
  });

  describe('findAll', () => {
    it('should return paginated diagnostic types without search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1 });

      expect(diagnosticTypeModel.paginate).toHaveBeenCalledWith({
        where: {},
        orderBy: { updatedAt: 'desc' },
      });
      expect(diagnosticTypeModel.withPages).toHaveBeenCalledWith({
        limit: 10,
        page: 1,
        includePageCount: true,
      });

      expect(result.data).toHaveLength(1);
      expect(result.meta.totalCount).toBe(1);
    });

    it('should return paginated diagnostic types with search query', async () => {
      const result = await service.findAll({ limit: 10, page: 1, search: 'Tono' });

      expect(diagnosticTypeModel.paginate).toHaveBeenCalledWith({
        where: {
          name: { contains: 'Tono', mode: 'insensitive' },
        },
        orderBy: { updatedAt: 'desc' },
      });

      expect(result.data).toHaveLength(1);
    });

    it('should return empty pagination if no diagnostic types found', async () => {
      diagnosticTypeModel.withPages.mockResolvedValueOnce({
        data: [],
        meta: { totalCount: 0, pageCount: 0, currentPage: 1, perPage: 10 },
      });

      const result = await service.findAll({ limit: 10, page: 1 });
      expect(result.data).toHaveLength(0);
      expect(result.meta.totalCount).toBe(0);
    });
  });

  describe('findOne', () => {
    it('should return a diagnostic type if found', async () => {
      const result = await service.findOne(1);

      expect(diagnosticTypeModel.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockDiagnosticType.id);
      expect(result.name).toEqual(mockDiagnosticType.name);
    });

    it('should throw NotFoundException if diagnostic type is not found', async () => {
      diagnosticTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
      await expect(service.findOne(999)).rejects.toThrow('Diagnostic Type with ID 999 not found');
    });
  });

  describe('update', () => {
    it('should update a diagnostic type', async () => {
      const updateDto: UpdateDiagnosticTypeDto = { name: 'Nuovo Nome' };

      const result = await service.update(1, updateDto);

      expect(diagnosticTypeModel.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updateDto,
      });
      expect(result.name).toEqual('Nuovo Nome');
    });
      
    it('should throw NotFoundException if diagnostic type to update is not found', async () => {
      diagnosticTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.update(999, { name: 'Test' })).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a diagnostic type', async () => {
      const result = await service.remove(1);

      expect(diagnosticTypeModel.delete).toHaveBeenCalledWith({ where: { id: 1 } });
      expect(result.id).toEqual(mockDiagnosticType.id);
    });

    it('should throw NotFoundException if diagnostic type to remove is not found', async () => {
      diagnosticTypeModel.findUnique.mockResolvedValue(null);

      await expect(service.remove(999)).rejects.toThrow(NotFoundException);
    });
  });
});
