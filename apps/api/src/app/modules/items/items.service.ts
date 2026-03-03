import { Injectable } from '@nestjs/common';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { ItemTreeNodeDto, ItemTreeResponseDto, Pagination } from '@eyesup/contracts';
import { FindAllDto } from '../../dto/find-all.dto';
import { GetItemTreeQueryDto } from './dto/get-item-tree.query.dto';
import { ItemsTreeService } from './items-tree.service';
import { ItemFilters, ItemsPersistenceService } from './items-persistence.service';
import { ItemsReorderService } from './items-reorder.service';
import { ItemsVersioningService } from './items-versioning.service';

@Injectable()
export class ItemsService {
  constructor(
    private readonly persistence: ItemsPersistenceService,
    private readonly tree: ItemsTreeService,
    private readonly reorderService: ItemsReorderService,
    private readonly versioning: ItemsVersioningService,
  ) {}

  async create(dto: CreateItemDto) {
    const { templateVersionId, idMap } = await this.versioning.ensureMutableVersion(dto.templateVersionId);

    // If forked, map parentId to new version if provided
    let parentId = dto.parentId;
    if (idMap && parentId) {
      parentId = idMap.get(parentId) ?? parentId;
    }

    return this.persistence.create({ ...dto, templateVersionId, parentId });
  }

  async findAll(pageDto: FindAllDto, filters?: ItemFilters): Promise<Pagination<ItemTreeNodeDto>> {
    return this.persistence.findAll(pageDto, filters);
  }

  async findOne(id: number) {
    return this.persistence.findOne(id);
  }

  async update(id: number, dto: UpdateItemDto) {
    const item = await this.persistence.findOne(id);
    const { templateVersionId, idMap } = await this.versioning.ensureMutableVersion(item.templateVersionId);

    // If forked, we must operate on the new item ID
    let targetId = id;
    if (templateVersionId !== item.templateVersionId && idMap) {
      targetId = idMap.get(id) ?? id;

      // Also update parentId in DTO if it's being changed
      if (dto.parentId) {
        dto.parentId = idMap.get(dto.parentId) ?? dto.parentId;
      }
    }

    return this.persistence.update(targetId, dto);
  }

  async remove(id: number) {
    const item = await this.persistence.findOne(id);
    const { templateVersionId, idMap } = await this.versioning.ensureMutableVersion(item.templateVersionId);

    let targetId = id;
    if (templateVersionId !== item.templateVersionId && idMap) {
      targetId = idMap.get(id) ?? id;
    }

    return this.persistence.remove(targetId);
  }

  async reorder(ids: number[]) {
    if (ids.length === 0) return;

    const item = await this.persistence.findOne(ids[0]);
    const { templateVersionId, idMap } = await this.versioning.ensureMutableVersion(item.templateVersionId);

    let targetIds = ids;
    if (templateVersionId !== item.templateVersionId && idMap) {
      targetIds = ids.map((id) => idMap.get(id) ?? id);
    }

    return this.reorderService.reorder(targetIds);
  }

  async getTree(templateVersionId: number, query: GetItemTreeQueryDto): Promise<ItemTreeResponseDto> {
    return this.tree.getTree(templateVersionId, query);
  }
}
