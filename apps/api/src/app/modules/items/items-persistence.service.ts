import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ItemStatus, Prisma } from '@prisma/client';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import { PrismaService, PrismaWithPagination } from '@eyesup/db';
import { CreateItemDto, CreateValueDefDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { ItemTreeNodeDto, Pagination } from '@eyesup/contracts';
import { FindAllDto } from '../../dto/find-all.dto';

export interface ItemFilters {
    templateVersionId?: number;
    parentId?: number | null;
    status?: string | ItemStatus;
    q?: string;
}

type Transaction = Parameters<Parameters<PrismaWithPagination['$transaction']>[0]>[0];

@Injectable()
export class ItemsPersistenceService {
    constructor(private readonly prisma: PrismaService) { }

    async create(dto: CreateItemDto) {
        const parentId = dto.parentId ?? null;
        this.validateCreate(dto);

        if (parentId != null) {
            await this.validateParent(parentId, dto.templateVersionId);
        }

        const itemSeq = await this.getNextSequence(dto.templateVersionId, parentId, dto.seq);
        const valuesCreate = this.mapValuesForCreate(dto.values);
        const childrenData = this.mapChildrenForCreate(dto.children, dto.templateVersionId);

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
            this.handlePrismaError(e, dto.templateVersionId);
        }
    }

    async update(id: number, dto: UpdateItemDto) {
        const existing = await this.findOne(id);
        if (dto.parentId !== undefined) {
            await this.validateParentUpdate(id, dto.parentId, existing.templateVersionId);
        }

        try {
            return await this.prisma.prisma.$transaction(async (tx) => {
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

                if (dto.values !== undefined) {
                    await this.replaceValues(tx, id, dto.values);
                }

                if (dto.children !== undefined) {
                    await this.replaceChildren(tx, id, dto.children, existing.templateVersionId);
                }

                return tx.itemDef.findUnique({
                    where: { id },
                    include: {
                        values: { orderBy: { seq: 'asc' } },
                        children: { include: { values: { orderBy: { seq: 'asc' } } }, orderBy: { seq: 'asc' } }
                    },
                });
            });
        } catch (e) {
            this.handlePrismaError(e);
        }
    }

    async findAll(pageDto: FindAllDto, filters?: ItemFilters): Promise<Pagination<ItemTreeNodeDto>> {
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

        return result as unknown as Pagination<ItemTreeNodeDto>;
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

    async remove(id: number) {
        await this.findOne(id);
        return this.prisma.prisma.itemDef.delete({ where: { id } });
    }

    private validateCreate(dto: CreateItemDto) {
        if (dto.type !== 'father' && (!dto.values || dto.values.length === 0)) {
            throw new BadRequestException('Gli item non-father devono avere almeno un value');
        }
        if (dto.type === 'father' && dto.values?.length) {
            throw new BadRequestException('Gli item father non devono avere values');
        }
    }

    private async validateParent(parentId: number, templateVersionId: number) {
        const parent = await this.prisma.prisma.itemDef.findUnique({
            where: { id: parentId },
            select: { templateVersionId: true },
        });
        if (!parent) throw new BadRequestException(`parentId=${parentId} non esiste`);
        if (parent.templateVersionId !== templateVersionId) {
            throw new BadRequestException(`parentId=${parentId} non appartiene allo stesso template`);
        }
    }

    private async getNextSequence(templateVersionId: number, parentId: number | null, providedSeq?: number): Promise<number> {
        if (providedSeq !== undefined) return providedSeq;
        const last = await this.prisma.prisma.itemDef.findFirst({
            where: { templateVersionId, parentId },
            orderBy: { seq: 'desc' },
            select: { seq: true },
        });
        return (last?.seq ?? -1) + 1;
    }

    private mapValuesForCreate(values?: CreateValueDefDto[]) {
        return values?.map((v, i) => ({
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
    }

    private mapChildrenForCreate(children: CreateItemDto[] | undefined, templateVersionId: number) {
        return (children ?? []).map((child, i) => ({
            templateVersionId,
            label: child.label,
            type: child.type,
            seq: child.seq ?? i + 1,
            eyeScope: child.eyeScope ?? undefined,
            description: child.description ?? null,
            status: child.status ?? undefined,
            values: {
                create: this.mapValuesForCreate(child.values)
            }
        }));
    }

    private async validateParentUpdate(id: number, parentId: number | null, templateVersionId: number) {
        if (parentId === id) throw new BadRequestException('parentId non può essere uguale a id');
        if (parentId) {
            await this.validateParent(parentId, templateVersionId);
        }
    }

    private async replaceValues(tx: Transaction, itemDefId: number, values: CreateValueDefDto[]) {
        await tx.valueDef.deleteMany({ where: { itemDefId } });
        if (values.length > 0) {
            await tx.valueDef.createMany({
                data: values.map((v, idx) => ({
                    itemDefId,
                    label: v.label,
                    type: v.type,
                    seq: v.seq ?? idx + 1,
                    min: v.min ?? null,
                    max: v.max ?? null,
                    interval: v.interval ?? null,
                    dataJson: (v.dataJson as Prisma.InputJsonValue) ?? null,
                    metaJson: (v.metaJson as Prisma.InputJsonValue) ?? null,
                    def: v.def ?? null,
                    dictionaryId: v.dictionaryId ?? null,
                })),
            });
        }
    }

    private async replaceChildren(tx: Transaction, parentId: number, children: CreateItemDto[], templateVersionId: number) {
        await tx.itemDef.deleteMany({ where: { parentId } });
        for (const [idx, child] of children.entries()) {
            await tx.itemDef.create({
                data: {
                    templateVersionId,
                    label: child.label,
                    type: child.type,
                    seq: child.seq ?? idx + 1,
                    eyeScope: child.eyeScope ?? undefined,
                    parentId,
                    description: child.description ?? null,
                    status: child.status ?? undefined,
                    values: {
                        create: this.mapValuesForCreate(child.values).map(v => ({
                            ...v,
                            dataJson: v.dataJson as Prisma.InputJsonValue,
                            metaJson: v.metaJson as Prisma.InputJsonValue
                        }))
                    }
                } as Prisma.ItemDefUncheckedCreateInput
            });
        }
    }

    private handlePrismaError(e: unknown, templateVersionId?: number) {
        if (e instanceof PrismaClientKnownRequestError && e.code === 'P2002') {
            throw new BadRequestException(
                `Vincolo di unicità violato${templateVersionId ? ` (templateVersionId=${templateVersionId})` : ''}.`,
            );
        }
        throw e;
    }
}
