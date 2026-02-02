import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ItemStatus, Prisma } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PrismaService } from '@eyesup/db';

import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import {
  ItemTreeNodeDto,
  ItemTreeResponseDto,
  Pagination,
  PaginationMeta,
  ValueDefDto,
} from '@eyesup/contracts';
import { FindAllDto } from '../../dto/find-all.dto';
import { GetItemTreeQueryDto } from './dto/get-item-tree.query.dto';

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) { }

  async create(dto: CreateItemDto) {
    const parentId = dto.parentId ?? null;

    if (dto.type !== 'father' && (!dto.values || dto.values.length === 0)) {
      throw new BadRequestException('Gli item non-father devono avere almeno un value');
    }
    if (dto.type === 'father' && dto.values?.length) {
      throw new BadRequestException('Gli item father non devono avere values');
    }

    if (parentId != null) {
      const parent = await this.prisma.prisma.itemDef.findUnique({
        where: { id: parentId },
        select: { id: true, templateVersionId: true },
      });

      if (!parent) throw new BadRequestException(`parentId=${parentId} non esiste`);
      if (parent.templateVersionId !== dto.templateVersionId) {
        throw new BadRequestException(`parentId=${parentId} non appartiene allo stesso templateVersionId`);
      }
    }

    const last = await this.prisma.prisma.itemDef.findFirst({
      where: { templateVersionId: dto.templateVersionId, parentId },
      orderBy: { seq: 'desc' },
      select: { seq: true },
    });
    const itemSeq = dto.seq ?? (last?.seq ?? -1) + 1;

    const valuesCreate =
      dto.values?.map((v, i) => ({
        legacyId: null,
        code: null,
        label: v.label,
        seq: v.seq ?? i + 1,
        type: v.type,
        min: v.min ?? null,
        max: v.max ?? null,
        interval: v.interval ?? null,
        dataJson: v.dataJson ?? null,
        metaJson: v.metaJson ?? null,
        def: v.def ?? null,
        dictionaryId: v.dictionaryId ?? null,
      })) ?? [];

    const childrenData = (dto.children ?? []).map((child, i) => ({
      templateVersionId: dto.templateVersionId,
      label: child.label,
      type: child.type,
      seq: child.seq ?? i + 1,
      eyeScope: child.eyeScope ?? undefined,
      description: child.description ?? null,
      status: child.status ?? undefined,
      values: {
        create: child.values?.map((v, vi) => ({
          label: v.label,
          type: v.type,
          seq: v.seq ?? vi + 1,
          min: v.min ?? null,
          max: v.max ?? null,
          interval: v.interval ?? null,
          dataJson: v.dataJson ?? null,
          metaJson: v.metaJson ?? null,
          def: v.def ?? null,
          dictionaryId: v.dictionaryId ?? null,
        })) ?? []
      }
    }));

    try {
      return await this.prisma.prisma.itemDef.create({
        data: {
          templateVersionId: dto.templateVersionId,
          code: null,
          label: dto.label,
          seq: itemSeq,
          type: dto.type,
          eyeScope: dto.eyeScope ?? undefined,
          parentId,
          description: dto.description ?? null,
          status: dto.status ?? undefined,

          ...(valuesCreate.length ? { values: { create: valuesCreate } } : {}),
          ...(childrenData.length ? { children: { create: childrenData } } : {}),
        } as Prisma.ItemDefUncheckedCreateInput,
        include: { values: true, children: { include: { values: true } } },
      });
    } catch (e) {
      if (e instanceof PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException(
          `Vincolo di unicità violato (templateVersionId=${dto.templateVersionId}).`,
        );
      }
      throw e;
    }
  }

  async findAll(
    pageDto: FindAllDto,
    filters?: {
      templateVersionId?: number;
      parentId?: number | null; // null => top-level
      status?: string;
      q?: string;
    },
  ): Promise<Pagination<ItemTreeNodeDto>> {
    const where: Prisma.ItemDefWhereInput = {};

    if (filters?.templateVersionId) where.templateVersionId = filters.templateVersionId;
    if (filters?.parentId !== undefined) where.parentId = filters.parentId;
    if (filters?.status) where.status = filters.status as ItemStatus;

    const q = (filters?.q ?? '').trim();
    if (q) {
      where.OR = [
        { label: { contains: q, mode: 'insensitive' } },
        { code: { contains: q, mode: 'insensitive' } },
      ];
    }

    const result = await this.prisma.prisma.itemDef
      .paginate({
        where,
        orderBy: [{ id: 'asc' }, { templateVersionId: 'asc' }, { parentId: 'asc' }, { seq: 'asc' }],
      })
      .withPages({
        limit: pageDto.limit,
        page: pageDto.page,
        includePageCount: true,
      });

    const { data, meta } = result as unknown as { data: ItemTreeNodeDto[]; meta: PaginationMeta };
    return { data, meta };
  }

  async findOne(id: number) {
    const item = await this.prisma.prisma.itemDef.findUnique({
      where: { id },
      include: {
        children: {
          include: { values: { orderBy: [{ seq: 'asc' }, { id: 'asc' }] } },
          orderBy: [{ seq: 'asc' }, { id: 'asc' }],
        },
        values: { orderBy: [{ seq: 'asc' }, { id: 'asc' }] },
      },
    });
    if (!item) throw new NotFoundException(`Item id=${id} non trovato`);
    return item;
  }

  async update(id: number, dto: UpdateItemDto) {
    const existing = await this.prisma.prisma.itemDef.findUnique({
      where: { id },
      select: { id: true, templateVersionId: true },
    });
    if (!existing) throw new NotFoundException(`Item id=${id} non trovato`);

    // parentId checks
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
      return await this.prisma.prisma.$transaction(async (tx) => {
        // 1) update item (NO templateVersionId / type in update)
        await tx.itemDef.update({
          where: { id },
          data: {
            label: dto.label ?? undefined,
            seq: dto.seq ?? undefined,
            eyeScope: dto.eyeScope ?? undefined,
            parentId: dto.parentId === undefined ? undefined : (dto.parentId ?? null),
            description: dto.description === undefined ? undefined : (dto.description ?? null),
            status: dto.status ?? undefined,
          },
        });

        // 2) values (replace completo se presenti)
        if (dto.values !== undefined) {
          await tx.valueDef.deleteMany({ where: { itemDefId: id } });

          if (dto.values.length > 0) {
            await tx.valueDef.createMany({
              data: dto.values.map((v, idx) => ({
                itemDefId: id,
                label: v.label,
                type: v.type,
                seq: v.seq ?? idx + 1,
                min: v.min ?? null,
                max: v.max ?? null,
                interval: v.interval ?? null,
                dataJson: v.dataJson ? (v.dataJson) : null,
                metaJson: v.metaJson ? (v.metaJson) : null,
                def: v.def ?? null,
                dictionaryId: v.dictionaryId ?? null,
              })),
            });
          }
        }

        // 3) children (replace completo come per i values)
        if (dto.children !== undefined) {
          await tx.itemDef.deleteMany({ where: { parentId: id } });

          for (const [idx, child] of dto.children.entries()) {
            await tx.itemDef.create({
              data: {
                templateVersionId: existing.templateVersionId,
                label: child.label,
                type: child.type,
                seq: child.seq ?? idx + 1,
                eyeScope: child.eyeScope ?? undefined,
                parentId: id,
                description: child.description ?? null,
                status: child.status ?? undefined,
                values: {
                  create: child.values?.map((v, vi) => ({
                    label: v.label,
                    type: v.type,
                    seq: v.seq ?? vi + 1,
                    min: v.min ?? null,
                    max: v.max ?? null,
                    interval: v.interval ?? null,
                    dataJson: v.dataJson ? (v.dataJson) : null,
                    metaJson: v.metaJson ? (v.metaJson) : null,
                    def: v.def ?? null,
                    dictionaryId: v.dictionaryId ?? null,
                  })) ?? []
                }
              } as Prisma.ItemDefUncheckedCreateInput
            });
          }
        }

        // 4) return item + values + children aggiornati
        return tx.itemDef.findUnique({
          where: { id },
          include: {
            values: { orderBy: { seq: 'asc' } },
            children: { include: { values: { orderBy: { seq: 'asc' } } }, orderBy: { seq: 'asc' } }
          },
        });
      });
    } catch (e) {
      if (e instanceof PrismaClientKnownRequestError && e.code === 'P2002') {
        throw new BadRequestException('Conflitto unique durante update item/values/children');
      }
      throw e;
    }
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.prisma.itemDef.delete({ where: { id } });
  }

  async reorder(ids: number[]) {
    return this.prisma.prisma.$transaction(async (tx) => {
      const updates = ids.map((id, index) =>
        tx.itemDef.update({
          where: { id },
          data: { seq: index },
        }),
      );
      return Promise.all(updates);
    });
  }

  async getTree(templateVersionId: number, query: GetItemTreeQueryDto): Promise<ItemTreeResponseDto> {
    const status = query.status ?? ItemStatus.ACTIVE;

    // 1) item_defs del template
    const rows = await this.prisma.prisma.itemDef.findMany({
      where: { templateVersionId, status },
      orderBy: [{ seq: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        templateVersionId: true,
        type: true,
        parentId: true,
        eyeScope: true,
        label: true,
        seq: true,
        description: true,
        status: true,
      },
    });

    const itemIds = rows.map((r) => r.id);
    if (itemIds.length === 0) return { templateVersionId, items: [] };

    // 2) value_defs associati
    const valueRows = await this.prisma.prisma.valueDef.findMany({
      where: { itemDefId: { in: itemIds } },
      orderBy: [{ itemDefId: 'asc' }, { seq: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        itemDefId: true,
        legacyId: true,
        label: true,
        seq: true,
        type: true,
        min: true,
        max: true,
        interval: true,
        dataJson: true,
        metaJson: true,
        def: true,
        dictionaryId: true,
      },
    });

    // group values by itemDefId
    const valuesByItemId = new Map<number, ValueDefDto[]>();
    for (const v of valueRows) {
      const arr = valuesByItemId.get(v.itemDefId);
      if (arr) arr.push(v);
      else valuesByItemId.set(v.itemDefId, [v]);
    }

    // build nodes
    const byId = new Map<number, ItemTreeNodeDto>();
    for (const r of rows) {
      byId.set(r.id, {
        ...r,
        parentId: r.parentId ?? null,
        children: [],
        values: valuesByItemId.get(r.id) ?? [],
      });
    }

    // attach to parents
    const roots: ItemTreeNodeDto[] = [];
    for (const node of byId.values()) {
      if (node.parentId == null) {
        roots.push(node);
      } else {
        const parent = byId.get(node.parentId);
        if (!parent)
          roots.push(node); // dati sporchi
        else parent.children.push(node);
      }
    }

    // sort children recursively
    const sortRec = (nodes: ItemTreeNodeDto[]) => {
      nodes.sort((a, b) => a.seq - b.seq || a.id - b.id);
      for (const n of nodes) sortRec(n.children);
    };
    sortRec(roots);

    // ✅ FILTER (itemLabel AND valueLabel)
    const itemLabel = query.itemLabel?.trim();
    const valueLabel = query.valueLabel?.trim();

    if (itemLabel || valueLabel) {
      const itemNeedle = itemLabel?.toLowerCase();
      const valueNeedle = valueLabel?.toLowerCase();

      // parentMatched = un antenato ha matchato l'itemLabel -> preserva struttura figli
      const filterNodeRec = (node: ItemTreeNodeDto, parentMatched = false): ItemTreeNodeDto | null => {
        const itemMatchesSelf = itemNeedle ? node.label.toLowerCase().includes(itemNeedle) : false;

        // Se il genitore ha matchato (o matcho io), voglio tenere l'intera struttura sotto ("Full list of subitems")
        // Nota: se ho cercato SOLO value (itemNeedle undefined), itemMatchesSelf è false, quindi non forzo la struttura.
        const shouldKeepStructure = parentMatched || itemMatchesSelf;

        const filteredChildren = node.children
          .map((c) => filterNodeRec(c, shouldKeepStructure))
          .filter((x): x is ItemTreeNodeDto => x !== null);

        // Il filtro values si applica SEMPRE se presente
        const filteredValues = valueNeedle
          ? node.values.filter((v) => v.label.toLowerCase().includes(valueNeedle))
          : node.values;

        let keep = false;

        if (shouldKeepStructure) {
          // Rule 2 & 4: Se matcho item (o padre matchato), tengo il nodo (e i figli sono stati processati con keep=true)
          keep = true;
        } else {
          // Logica standard se NON sto forzando la struttura
          const hasChildren = filteredChildren.length > 0;
          const hasValues = filteredValues.length > 0;

          if (itemNeedle && valueNeedle) {
            // Se cerco entrambi e non ho matchato Item, tengo solo se ho figli che matchano
            // (Strictly: Item Search fallita su di me. Se ho values che matchano ma Item no?
            // Rule 3: Se cerco Item e incrocia figlio... mostro padre. Qui sono il Padre.
            // Se filteredChildren > 0 -> keep.
            keep = hasChildren;
          } else if (itemNeedle) {
            // Solo filtro item -> tengo se ho figli (Rule 3)
            keep = hasChildren;
          } else if (valueNeedle) {
            // Solo filtro value -> tengo se ho values o figli
            keep = hasValues || hasChildren;
          }
        }

        if (!keep) return null;

        return {
          ...node,
          children: filteredChildren,
          values: filteredValues,
        };
      };

      const filteredRoots = roots
        .map((node) => filterNodeRec(node, false))
        .filter((x): x is ItemTreeNodeDto => x !== null);

      return { templateVersionId, items: filteredRoots };
    }

    return { templateVersionId, items: roots };
  }
}
