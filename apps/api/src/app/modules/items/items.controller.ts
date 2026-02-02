import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ItemsService } from './items.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { FindAllDto } from '../../dto/find-all.dto';
import { GetItemTreeQueryDto } from './dto/get-item-tree.query.dto';
import { ItemTreeResponseDto } from '@eyesup/contracts';
import { ReorderItemsDto } from './dto/reorder-items.dto';

@Controller('items')
export class ItemsController {
  constructor(private readonly itemsService: ItemsService) { }

  @Post()
  create(@Body() dto: CreateItemDto) {
    return this.itemsService.create(dto);
  }

  @Post('reorder')
  reorder(@Body() dto: ReorderItemsDto) {
    return this.itemsService.reorder(dto.ids);
  }

  @Get()
  findAll(
    @Query() pageDto: FindAllDto,
    @Query('templateVersionId') templateVersionId?: string,
    @Query('parentId') parentId?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
  ) {
    return this.itemsService.findAll(pageDto, {
      templateVersionId: templateVersionId ? Number(templateVersionId) : undefined,
      // parentId:
      // - assente => nessun filtro
      // - "null" => top-level (parentId = null)
      // - numero => figli di quel parent
      parentId:
        parentId === undefined ? undefined : parentId === 'null' || parentId === '' ? null : Number(parentId),
      status: status?.trim() || undefined,
      q: q?.trim() || undefined,
    });
  }

  @Get('tree')
  getTree(
    @Query('templateVersionId', ParseIntPipe) templateVersionId: number,
    @Query() query: GetItemTreeQueryDto,
  ): Promise<ItemTreeResponseDto> {
    return this.itemsService.getTree(templateVersionId, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.itemsService.findOne(Number(id));
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateItemDto) {
    return this.itemsService.update(Number(id), dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.itemsService.remove(Number(id));
  }
}
