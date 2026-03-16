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

const mockPrismaService = {
    prisma: {
        drug: {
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
        },
    },
};

describe('DrugsService', () => {
    let service: DrugsService;
    let prisma: PrismaService;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DrugsService,
                { provide: PrismaService, useValue: mockPrismaService },
            ],
        }).compile();

        service = module.get<DrugsService>(DrugsService);
        prisma = module.get<PrismaService>(PrismaService);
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

            expect(mockPrismaService.prisma.drug.create).toHaveBeenCalledWith({ data: createDto });
            expect(result.id).toEqual(mockDrug.id);
            expect(result.name).toEqual(mockDrug.name);
            expect(result.createdAt).toEqual(mockDate.toISOString());
        });
    });

    describe('findAll', () => {
        it('should return paginated drugs without search query', async () => {
            const result = await service.findAll({ limit: 10, page: 1 });

            expect(mockPrismaService.prisma.drug.paginate).toHaveBeenCalledWith({
                where: {},
                orderBy: { name: 'asc' },
            });
            expect(mockPrismaService.prisma.drug.withPages).toHaveBeenCalledWith({
                limit: 10,
                page: 1,
                includePageCount: true,
            });

            expect(result.data).toHaveLength(1);
            expect(result.meta.totalCount).toBe(1);
        });

        it('should return paginated drugs with search query', async () => {
            const result = await service.findAll({ limit: 10, page: 1, search: 'Para' });

            expect(mockPrismaService.prisma.drug.paginate).toHaveBeenCalledWith({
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
    });

    describe('findOne', () => {
        it('should return a drug if found', async () => {
            const result = await service.findOne(1);

            expect(mockPrismaService.prisma.drug.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
            expect(result.id).toEqual(mockDrug.id);
        });

        it('should throw NotFoundException if drug is not found', async () => {
            mockPrismaService.prisma.drug.findUnique.mockResolvedValue(null);

            await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
            await expect(service.findOne(999)).rejects.toThrow('Farmaco con id 999 non trovato');
        });
    });

    describe('update', () => {
        it('should update a drug', async () => {
            const updateDto: UpdateDrugDto = { brand: 'NuovaBrand' };

            const result = await service.update(1, updateDto);

            expect(mockPrismaService.prisma.drug.update).toHaveBeenCalledWith({
                where: { id: 1 },
                data: updateDto,
            });
            expect(result.brand).toEqual('NuovaBrand');
        });
    });

    describe('remove', () => {
        it('should delete a drug', async () => {
            const result = await service.remove(1);

            expect(mockPrismaService.prisma.drug.delete).toHaveBeenCalledWith({ where: { id: 1 } });
            expect(result.id).toEqual(mockDrug.id);
        });
    });
});
