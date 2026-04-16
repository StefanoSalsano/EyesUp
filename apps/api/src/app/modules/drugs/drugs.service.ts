import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { CreateDrugDto } from './dto/create-drug.dto';
import { UpdateDrugDto } from './dto/update-drug.dto';
import { FindDrugsDto } from './dto/find-drugs.dto';
import { DrugResponseDto, Pagination, PaginationMeta } from '@eyesup/contracts';

type DrugEntity = {
  id: number;
  name: string;
  brand: string | null;
  purpose: string | null;
  dosage: string | null;
  pharmaceuticalForm: string | null;
  activeIngredient: string | null;
  excipients: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

@Injectable()
export class DrugsService {
  constructor(private db: PrismaService) {}

  async create(data: CreateDrugDto): Promise<DrugResponseDto> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const drug = (await (this.db.prisma as any).drug.create({ data })) as DrugEntity;
    return this.toDrugPublic(drug);
  }

  async findAll(query: FindDrugsDto): Promise<Pagination<DrugResponseDto>> {
    const { limit, page, search } = query;

    const where =
      search && search.trim().length > 0
        ? {
            OR: [
              { name: { contains: search.trim(), mode: 'insensitive' as const } },
              { brand: { contains: search.trim(), mode: 'insensitive' as const } },
              { activeIngredient: { contains: search.trim(), mode: 'insensitive' as const } },
            ],
          }
        : {};

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = await (this.db.prisma as any).drug
      .paginate({ where, orderBy: { name: 'asc' } })
      .withPages({ limit, page, includePageCount: true });

    const { data, meta } = result as { data: DrugEntity[]; meta: PaginationMeta };

    return {
      data: data.map((d) => this.toDrugPublic(d)),
      meta,
    };
  }

  async findOne(id: number): Promise<DrugResponseDto> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const drug = (await (this.db.prisma as any).drug.findUnique({ where: { id } })) as DrugEntity | null;
    if (!drug) throw new NotFoundException(`Farmaco con id ${id} non trovato`);
    return this.toDrugPublic(drug);
  }

  async update(id: number, data: UpdateDrugDto): Promise<DrugResponseDto> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const drug = (await (this.db.prisma as any).drug.update({ where: { id }, data })) as DrugEntity;

    // Aggiorno il nome e il brand anche per tutti i trattamenti associati per mantenere la coerenza
    // qualora il farmaco venga successivamente eliminato e rimanga solo lo snapshot
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (this.db.prisma as any).treatment.updateMany({
      where: { drugId: id },
      data: {
        drugName: drug.name,
        drugBrand: drug.brand,
      },
    });

    return this.toDrugPublic(drug);
  }

  async remove(id: number): Promise<DrugResponseDto> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const drug = (await (this.db.prisma as any).drug.delete({ where: { id } })) as DrugEntity;
    return this.toDrugPublic(drug);
  }

  private toDrugPublic(d: DrugEntity): DrugResponseDto {
    return {
      id: d.id,
      name: d.name,
      brand: d.brand,
      purpose: d.purpose,
      dosage: d.dosage,
      pharmaceuticalForm: d.pharmaceuticalForm,
      activeIngredient: d.activeIngredient,
      excipients: d.excipients,
      notes: d.notes,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    };
  }
}
