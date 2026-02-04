import { Injectable } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';

@Injectable()
export class ItemsReorderService {
    constructor(private readonly prisma: PrismaService) { }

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
}
