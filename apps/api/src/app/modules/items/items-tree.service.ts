import { Injectable } from '@nestjs/common';
import { EyeScope, ItemStatus } from '@prisma/client';
import { PrismaService } from '@eyesup/db';
import {
    ItemTreeNodeDto,
    ItemTreeResponseDto,
    ValueDefDto,
} from '@eyesup/contracts';
import { GetItemTreeQueryDto } from './dto/get-item-tree.query.dto';

interface ItemDefRow {
    id: number;
    templateVersionId: number;
    type: string;
    parentId: number | null;
    eyeScope: EyeScope | null;
    label: string;
    seq: number;
    description: string | null;
    status: ItemStatus;
}

@Injectable()
export class ItemsTreeService {
    constructor(private readonly prisma: PrismaService) { }

    async getTree(templateVersionId: number, query: GetItemTreeQueryDto): Promise<ItemTreeResponseDto> {
        const status = query.status ?? ItemStatus.ACTIVE;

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
        }) as unknown as ItemDefRow[];

        const itemIds = rows.map((r) => r.id);
        if (itemIds.length === 0) return { templateVersionId, items: [] };

        const valueRows = await this.prisma.prisma.valueDef.findMany({
            where: { itemDefId: { in: itemIds } },
            orderBy: [{ itemDefId: 'asc' }, { seq: 'asc' }, { id: 'asc' }],
        }) as unknown as ValueDefDto[];

        const valuesByItemId = this.groupValuesByItemId(valueRows);
        const nodesById = this.buildNodesMap(rows, valuesByItemId);
        const roots = this.assembleTree(nodesById);

        this.sortTreeRecursively(roots);

        if (query.itemLabel?.trim() || query.valueLabel?.trim()) {
            return {
                templateVersionId,
                items: this.filterTree(roots, query.itemLabel, query.valueLabel),
            };
        }

        return { templateVersionId, items: roots };
    }

    private groupValuesByItemId(valueRows: ValueDefDto[]): Map<number, ValueDefDto[]> {
        const valuesByItemId = new Map<number, ValueDefDto[]>();
        for (const v of valueRows) {
            const arr = valuesByItemId.get(v.itemDefId);
            if (arr) arr.push(v);
            else valuesByItemId.set(v.itemDefId, [v]);
        }
        return valuesByItemId;
    }

    private buildNodesMap(rows: ItemDefRow[], valuesByItemId: Map<number, ValueDefDto[]>): Map<number, ItemTreeNodeDto> {
        const byId = new Map<number, ItemTreeNodeDto>();
        for (const r of rows) {
            byId.set(r.id, {
                ...r,
                parentId: r.parentId ?? null,
                children: [],
                values: valuesByItemId.get(r.id) ?? [],
            });
        }
        return byId;
    }

    private assembleTree(byId: Map<number, ItemTreeNodeDto>): ItemTreeNodeDto[] {
        const roots: ItemTreeNodeDto[] = [];
        for (const node of byId.values()) {
            if (node.parentId == null) {
                roots.push(node);
            } else {
                const parent = byId.get(node.parentId);
                if (!parent) roots.push(node);
                else parent.children.push(node);
            }
        }
        return roots;
    }

    private sortTreeRecursively(nodes: ItemTreeNodeDto[]) {
        nodes.sort((a, b) => a.seq - b.seq || a.id - b.id);
        for (const n of nodes) {
            if (n.children.length) this.sortTreeRecursively(n.children);
        }
    }

    private filterTree(roots: ItemTreeNodeDto[], itemLabel?: string, valueLabel?: string): ItemTreeNodeDto[] {
        const itemNeedle = itemLabel?.trim().toLowerCase();
        const valueNeedle = valueLabel?.trim().toLowerCase();

        const filterNodeRec = (node: ItemTreeNodeDto, parentMatched = false): ItemTreeNodeDto | null => {
            const itemMatchesSelf = itemNeedle ? node.label.toLowerCase().includes(itemNeedle) : false;
            const shouldKeepStructure = parentMatched || itemMatchesSelf;

            const filteredChildren = node.children
                .map((c) => filterNodeRec(c, shouldKeepStructure))
                .filter((x): x is ItemTreeNodeDto => x !== null);

            const filteredValues = valueNeedle
                ? node.values.filter((v) => v.label.toLowerCase().includes(valueNeedle))
                : node.values;

            let keep = false;
            if (shouldKeepStructure) {
                keep = true;
            } else {
                const hasChildren = filteredChildren.length > 0;
                const hasValues = filteredValues.length > 0;

                if (itemNeedle && valueNeedle) {
                    keep = hasChildren;
                } else if (itemNeedle) {
                    keep = hasChildren;
                } else if (valueNeedle) {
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

        return roots
            .map((node) => filterNodeRec(node, false))
            .filter((x): x is ItemTreeNodeDto => x !== null);
    }
}
