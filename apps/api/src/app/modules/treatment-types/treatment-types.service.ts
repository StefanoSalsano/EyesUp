import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { CreateTreatmentTypeDto } from './dto/create-treatment-type.dto';
import { UpdateTreatmentTypeDto } from './dto/update-treatment-type.dto';
import { FindTreatmentTypesDto } from './dto/find-treatment-types.dto';
import { TreatmentType, Prisma } from '@prisma/client';
import { TreatmentTypeResponseDto, Pagination, PaginationMeta } from '@eyesup/contracts';

@Injectable()
export class TreatmentTypesService {
  constructor(private db: PrismaService) {}

  private mapToDto(treatmentType: TreatmentType): TreatmentTypeResponseDto {
    return {
      id: treatmentType.id,
      name: treatmentType.name,
      hasDrug: treatmentType.hasDrug,
      createdAt: treatmentType.createdAt.toISOString(),
      updatedAt: treatmentType.updatedAt.toISOString(),
    };
  }

  async create(createTreatmentTypeDto: CreateTreatmentTypeDto): Promise<TreatmentTypeResponseDto> {
    const item = await this.db.prisma.treatmentType.create({
      data: createTreatmentTypeDto,
    });
    return this.mapToDto(item);
  }

  async findAll(query: FindTreatmentTypesDto): Promise<Pagination<TreatmentTypeResponseDto>> {
    const { page = 1, limit = 10, search } = query;

    const where: Prisma.TreatmentTypeWhereInput = {};
    if (search && search.trim().length > 0) {
      where.name = { contains: search.trim(), mode: 'insensitive' };
    }

    const result = await this.db.prisma.treatmentType
      .paginate({ where, orderBy: { updatedAt: 'desc' } })
      .withPages({ limit, page, includePageCount: true });

    const { data, meta } = result as unknown as { data: TreatmentType[]; meta: PaginationMeta };

    return {
      data: data.map((item) => this.mapToDto(item)),
      meta,
    };
  }

  async findOne(id: number): Promise<TreatmentTypeResponseDto> {
    const item = await this.db.prisma.treatmentType.findUnique({
      where: { id },
    });
    if (!item) {
      throw new NotFoundException(`Treatment Type with ID ${id} not found`);
    }
    return this.mapToDto(item);
  }

  async update(id: number, updateTreatmentTypeDto: UpdateTreatmentTypeDto): Promise<TreatmentTypeResponseDto> {
    const existing = await this.db.prisma.treatmentType.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Treatment Type with ID ${id} not found`);
    }

    const item = await this.db.prisma.treatmentType.update({
      where: { id },
      data: updateTreatmentTypeDto,
    });
    return this.mapToDto(item);
  }

  async remove(id: number): Promise<TreatmentTypeResponseDto> {
    const existing = await this.db.prisma.treatmentType.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Treatment Type with ID ${id} not found`);
    }

    const item = await this.db.prisma.treatmentType.delete({
      where: { id },
    });
    return this.mapToDto(item);
  }
}
