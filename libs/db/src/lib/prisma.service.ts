import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient, Prisma } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private readonly cfg: ConfigService) {
    const url = cfg.get<string>('DATABASE_URL', '');
    const nodeEnv = cfg.get<string>('NODE_ENV', 'development');
    const wantQueryLog = cfg.get<string>('PRISMA_LOG_LEVEL') === 'query';

    const options: Prisma.PrismaClientOptions = {
      errorFormat: nodeEnv === 'production' ? 'minimal' : 'pretty',
      datasources: { db: { url } },
      // 👉 Prisma logga su stdout senza usare $on
      log: wantQueryLog ? ['query', 'error', 'warn'] : ['error', 'warn'],
    };

    super(options);
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
