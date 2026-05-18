import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { CreateDiagnosticTypeDto } from './dto/create-diagnostic-type.dto';
import { UpdateDiagnosticTypeDto } from './dto/update-diagnostic-type.dto';
import { FindDiagnosticTypesDto } from './dto/find-diagnostic-types.dto';
import { DiagnosticType, Prisma } from '@prisma/client';
import { DiagnosticTypeResponseDto, Pagination, PaginationMeta } from '@eyesup/contracts';

@Injectable()
export class DiagnosticTypesService {
  constructor(private db: PrismaService) {}

  private mapToDto(diagnosticType: DiagnosticType): DiagnosticTypeResponseDto {
    return {
      id: diagnosticType.id,
      name: diagnosticType.name,
      createdAt: diagnosticType.createdAt.toISOString(),
      updatedAt: diagnosticType.updatedAt.toISOString(),
    };
  }

  async create(createDto: CreateDiagnosticTypeDto): Promise<DiagnosticTypeResponseDto> {
    const item = await this.db.prisma.diagnosticType.create({
      data: createDto,
    });
    return this.mapToDto(item);
  }

  async findAll(query: FindDiagnosticTypesDto): Promise<Pagination<DiagnosticTypeResponseDto>> {
    const { page = 1, limit = 10, search } = query;

    const where: Prisma.DiagnosticTypeWhereInput = {};
    if (search && search.trim().length > 0) {
      where.name = { contains: search.trim(), mode: 'insensitive' };
    }

    const result = await this.db.prisma.diagnosticType
      .paginate({ where, orderBy: { updatedAt: 'desc' } })
      .withPages({ limit, page, includePageCount: true });

    const { data, meta } = result as unknown as { data: DiagnosticType[]; meta: PaginationMeta };

    return {
      data: data.map((item) => this.mapToDto(item)),
      meta,
    };
  }

  async findOne(id: number): Promise<DiagnosticTypeResponseDto> {
    const item = await this.db.prisma.diagnosticType.findUnique({
      where: { id },
    });
    if (!item) {
      throw new NotFoundException(`Diagnostic Type with ID ${id} not found`);
    }
    return this.mapToDto(item);
  }

  async update(id: number, updateDto: UpdateDiagnosticTypeDto): Promise<DiagnosticTypeResponseDto> {
    const existing = await this.db.prisma.diagnosticType.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Diagnostic Type with ID ${id} not found`);
    }

    const item = await this.db.prisma.diagnosticType.update({
      where: { id },
      data: updateDto,
    });
    return this.mapToDto(item);
  }

  async remove(id: number): Promise<DiagnosticTypeResponseDto> {
    const existing = await this.db.prisma.diagnosticType.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Diagnostic Type with ID ${id} not found`);
    }

    const item = await this.db.prisma.diagnosticType.delete({
      where: { id },
    });
    return this.mapToDto(item);
  }
}
