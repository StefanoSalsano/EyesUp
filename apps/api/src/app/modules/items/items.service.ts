import { Injectable } from '@nestjs/common';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import {
  ItemTreeNodeDto,
  ItemTreeResponseDto,
  Pagination,
} from '@eyesup/contracts';
import { FindAllDto } from '../../dto/find-all.dto';
import { GetItemTreeQueryDto } from './dto/get-item-tree.query.dto';
import { ItemsTreeService } from './items-tree.service';
import { ItemFilters, ItemsPersistenceService } from './items-persistence.service';
import { ItemsReorderService } from './items-reorder.service';

@Injectable()
export class ItemsService {
  constructor(
    private readonly persistence: ItemsPersistenceService,
    private readonly tree: ItemsTreeService,
    private readonly reorderService: ItemsReorderService,
  ) { }

  async create(dto: CreateItemDto) {
    return this.persistence.create(dto);
  }

  async findAll(pageDto: FindAllDto, filters?: ItemFilters): Promise<Pagination<ItemTreeNodeDto>> {
    return this.persistence.findAll(pageDto, filters);
  }

  async findOne(id: number) {
    return this.persistence.findOne(id);
  }

  async update(id: number, dto: UpdateItemDto) {
    return this.persistence.update(id, dto);
  }

  async remove(id: number) {
    return this.persistence.remove(id);
  }

  async reorder(ids: number[]) {
    return this.reorderService.reorder(ids);
  }

  async getTree(templateVersionId: number, query: GetItemTreeQueryDto): Promise<ItemTreeResponseDto> {
    return this.tree.getTree(templateVersionId, query);
  }
}
