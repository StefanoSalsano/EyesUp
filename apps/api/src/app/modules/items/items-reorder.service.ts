import { Injectable } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';

@Injectable()
export class ItemsReorderService {
  constructor(private readonly prisma: PrismaService) {}

  async reorder(ids: number[]) {
    const updates = ids.map((id, index) =>
      this.prisma.prisma.itemDef.update({
        where: { id },
        data: { seq: index },
      }),
    );
    return this.prisma.prisma.$transaction(updates);
  }
}
