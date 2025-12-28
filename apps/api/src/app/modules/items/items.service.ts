import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { PrismaService } from '@eyesup/db';

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateItemDto) {
    // parentId opzionale: se presente deve esistere ed essere nello stesso templateVersion
    if (dto.parentId) {
      const parent = await this.prisma.prisma.itemDef.findUnique({
        where: { id: dto.parentId },
        select: { id: true, templateVersionId: true },
      });
      if (!parent) throw new BadRequestException(`parentId=${dto.parentId} non esiste`);
      if (parent.templateVersionId !== dto.templateVersionId) {
        throw new BadRequestException(
          `parentId=${dto.parentId} non appartiene allo stesso templateVersionId`,
        );
      }
    }

    try {
      return await this.prisma.prisma.itemDef.create({
        data: {
          templateVersionId: dto.templateVersionId,
          code: dto.code,
          label: dto.label,
          seq: dto.seq,
          type: dto.type,
          eyeScope: dto.eyeScope, // se undefined usa default prisma/db
          parentId: dto.parentId ?? null,
          description: dto.description ?? null,
          status: dto.status,
        },
      });
    } catch (e: any) {
      // unique (templateVersionId, code)
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException(
          `Item già esistente: templateVersionId=${dto.templateVersionId} code="${dto.code}"`,
        );
      }
      throw e;
    }
  }

  async findAll(params?: {
    templateVersionId?: number;
    parentId?: number | null;
    status?: string;
    q?: string;
  }) {
    const where: Prisma.ItemDefWhereInput = {};

    if (params?.templateVersionId) where.templateVersionId = params.templateVersionId;
    if (params?.parentId !== undefined) where.parentId = params.parentId;
    if (params?.status) where.status = params.status as any;

    if (params?.q) {
      const q = params.q.trim();
      if (q) {
        where.OR = [
          { label: { contains: q, mode: 'insensitive' } },
          { code: { contains: q, mode: 'insensitive' } },
        ];
      }
    }

    return this.prisma.prisma.itemDef.findMany({
      where,
      orderBy: [{ templateVersionId: 'asc' }, { parentId: 'asc' }, { seq: 'asc' }, { id: 'asc' }],
    });
  }

  async findOne(id: number) {
    const item = await this.prisma.prisma.itemDef.findUnique({
      where: { id },
      include: {
        children: { orderBy: [{ seq: 'asc' }, { id: 'asc' }] },
        values: { orderBy: [{ seq: 'asc' }, { id: 'asc' }] },
      },
    });
    if (!item) throw new NotFoundException(`Item id=${id} non trovato`);
    return item;
  }

  async update(id: number, dto: UpdateItemDto) {
    const existing = await this.prisma.prisma.itemDef.findUnique({
      where: { id },
      select: { id: true, templateVersionId: true, parentId: true },
    });
    if (!existing) throw new NotFoundException(`Item id=${id} non trovato`);

    // Se stai cambiando parentId: deve esistere, stesso template, e non può essere se stesso
    if (dto.parentId !== undefined) {
      if (dto.parentId === id) throw new BadRequestException('parentId non può essere uguale a id');

      if (dto.parentId) {
        const parent = await this.prisma.prisma.itemDef.findUnique({
          where: { id: dto.parentId },
          select: { id: true, templateVersionId: true },
        });
        if (!parent) throw new BadRequestException(`parentId=${dto.parentId} non esiste`);
        if (parent.templateVersionId !== existing.templateVersionId) {
          throw new BadRequestException(
            `parentId=${dto.parentId} non appartiene allo stesso templateVersionId`,
          );
        }
      }
    }

    try {
      return await this.prisma.prisma.itemDef.update({
        where: { id },
        data: {
          // NB: templateVersionId NON lo faccio aggiornare qui (scelta intenzionale)
          code: dto.code,
          label: dto.label,
          seq: dto.seq,
          type: dto.type,
          eyeScope: dto.eyeScope,
          parentId: dto.parentId === undefined ? undefined : (dto.parentId ?? null),
          description: dto.description === undefined ? undefined : (dto.description ?? null),
          status: dto.status,
        },
      });
    } catch (e: any) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException(
          `Conflitto unique: code="${dto.code}" già usato su questo templateVersionId`,
        );
      }
      throw e;
    }
  }

  async remove(id: number) {
    await this.findOne(id); // per dare 404 se non esiste
    return this.prisma.prisma.itemDef.delete({ where: { id } });
  }
}
