import { Module } from '@nestjs/common';
import { ItemsService } from './items.service';
import { ItemsController } from './items.controller';
import { ItemsTreeService } from './items-tree.service';
import { ItemsPersistenceService } from './items-persistence.service';
import { ItemsReorderService } from './items-reorder.service';
import { ItemsVersioningService } from './items-versioning.service';
import { PrismaService } from '@eyesup/db';

@Module({
  controllers: [ItemsController],
  providers: [
    ItemsService,
    ItemsTreeService,
    ItemsPersistenceService,
    ItemsReorderService,
    ItemsVersioningService,
    PrismaService,
  ],
  exports: [
    ItemsService,
    ItemsTreeService,
    ItemsPersistenceService,
    ItemsReorderService,
    ItemsVersioningService,
  ],
})
export class ItemsModule {}
