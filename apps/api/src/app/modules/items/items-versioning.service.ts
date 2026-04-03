import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { Prisma } from '@prisma/client';

@Injectable()
export class ItemsVersioningService {
  private readonly logger = new Logger(ItemsVersioningService.name);

  constructor(private readonly db: PrismaService) {}

  /**
   * Checks if the current template version is used by any visit.
   * If yes, it forks the template (deep copy) and returns the NEW version ID.
   * If no, it returns the current version ID (mutable).
   */
  async ensureMutableVersion(
    templateVersionId: number,
  ): Promise<{ templateVersionId: number; idMap?: Map<number, number> }> {
    const isUsed = await this.isTemplateUsed(templateVersionId);

    if (!isUsed) {
      this.logger.debug(`Template ${templateVersionId} is unused. Modifying in-place.`);
      return { templateVersionId };
    }

    this.logger.log(`Template ${templateVersionId} is used by visits. Forking new version...`);
    const result = await this.forkTemplate(templateVersionId);
    return { templateVersionId: result.newVersionId, idMap: result.idMap };
  }

  private async isTemplateUsed(templateVersionId: number): Promise<boolean> {
    const count = await this.db.prisma.visit.count({
      where: { templateVersionId },
    });
    return count > 0;
  }

  private async forkTemplate(
    oldVersionId: number,
  ): Promise<{ newVersionId: number; idMap: Map<number, number> }> {
    const oldVersion = await this.db.prisma.templateVersion.findUnique({
      where: { id: oldVersionId },
    });

    if (!oldVersion) {
      throw new Error(`Template version ${oldVersionId} not found`);
    }

    const newName = `${oldVersion.name.split('_v')[0]}_v${Date.now()}`;

    const newVersion = await this.db.prisma.templateVersion.create({
      data: {
        name: newName,
      },
    });

    // Update any builds currently using this template to the new one
    await this.db.prisma.build.updateMany({
      where: { templateVersionId: oldVersionId },
      data: { templateVersionId: newVersion.id },
    });

    const rootItems = await this.db.prisma.itemDef.findMany({
      where: {
        templateVersionId: oldVersionId,
        parentId: null,
      },
      orderBy: { seq: 'asc' },
    });

    const idMap = new Map<number, number>();

    for (const item of rootItems) {
      await this.cloneItem(item.id, null, newVersion.id, idMap);
    }

    return { newVersionId: newVersion.id, idMap };
  }

  private async cloneItem(
    oldItemId: number,
    newParentId: number | null,
    newVersionId: number,
    idMap: Map<number, number>,
  ) {
    // Fetch full item with values and children
    const oldItem = await this.db.prisma.itemDef.findUnique({
      where: { id: oldItemId },
      include: {
        values: true,
        children: { select: { id: true }, orderBy: { seq: 'asc' } },
      },
    });

    if (!oldItem) return;

    // Create new item
    const newItem = await this.db.prisma.itemDef.create({
      data: {
        templateVersionId: newVersionId,
        parentId: newParentId,
        type: oldItem.type,
        eyeScope: oldItem.eyeScope,
        code: oldItem.code, // Keep same code, unique constraint is scoped by templateVersionId
        label: oldItem.label,
        seq: oldItem.seq,
        description: oldItem.description,
        status: oldItem.status,
      },
    });

    idMap.set(oldItemId, newItem.id);

    // Copy values
    if (oldItem.values.length > 0) {
      await this.db.prisma.valueDef.createMany({
        data: oldItem.values.map((v) => ({
          itemDefId: newItem.id,
          legacyId: null, // Clear legacyId to avoid uniqueness violation
          code: v.code,
          label: v.label,
          seq: v.seq,
          type: v.type,
          min: v.min,
          max: v.max,
          interval: v.interval,
          dataJson: v.dataJson as Prisma.InputJsonValue,
          metaJson: v.metaJson as Prisma.InputJsonValue,
          def: v.def,
          isPersistent: v.isPersistent,
          isRequired: v.isRequired,
          dictionaryId: v.dictionaryId,
        })),
      });
    }

    // Recursively clone children
    for (const child of oldItem.children) {
      await this.cloneItem(child.id, newItem.id, newVersionId, idMap);
    }
  }
}
