import { Injectable } from '@nestjs/common';
import { PrismaService } from '@eyesup/db';
import { AuditLogResponseDto, Pagination } from '@eyesup/contracts';

@Injectable()
export class AuditLogsService {
  constructor(private prisma: PrismaService) {}

  async createLog(
    userId: number,
    entityType: 'patient' | 'visit' | 'treatment' | 'diagnostic_activity',
    entityId: number,
    action: string,
  ): Promise<void> {
    await this.prisma.prisma.auditLog.create({
      data: {
        userId,
        entityType,
        entityId,
        action,
      },
    });
  }

  async findAll(page = 1, limit = 20): Promise<Pagination<AuditLogResponseDto>> {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.prisma.auditLog.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { name: true, surname: true, role: true },
          },
        },
      }),
      this.prisma.prisma.auditLog.count(),
    ]);

    return {
      data: data.map((log) => ({
        id: log.id,
        userId: log.userId,
        entityType: log.entityType as 'patient' | 'visit' | 'treatment',
        entityId: log.entityId,
        action: log.action,
        createdAt: log.createdAt,
        user: {
          name: log.user.name,
          surname: log.user.surname,
          role: log.user.role,
        },
      })),
      meta: {
        totalCount: total,
        pageCount: Math.ceil(total / limit),
        currentPage: page,
        isFirstPage: page === 1,
        isLastPage: page >= Math.ceil(total / limit),
        previousPage: page > 1 ? page - 1 : null,
        nextPage: page < Math.ceil(total / limit) ? page + 1 : page,
      },
    };
  }
}
