import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { pagination } from '@borscht/prisma-extension-pagination';
import { PrismaWithPagination } from './prisma.types';

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  public readonly prisma: PrismaWithPagination;

  constructor(private readonly cfg: ConfigService) {
    const url = cfg.get<string>('DATABASE_URL', '');
    const nodeEnv = cfg.get<string>('NODE_ENV', 'development');
    const wantQueryLog = cfg.get<string>('PRISMA_LOG_LEVEL') === 'query';

    const base = new PrismaClient({
      errorFormat: nodeEnv === 'production' ? 'minimal' : 'pretty',
      datasourceUrl: url, // Prisma v6
      log: wantQueryLog ? ['query', 'error', 'warn'] : ['error', 'warn'],
    });

    this.prisma = base.$extends(pagination());
  }

  async onModuleInit() {
    await this.prisma.$connect();
  }
  async onModuleDestroy() {
    await this.prisma.$disconnect();
  }
}
