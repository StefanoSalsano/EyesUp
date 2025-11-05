import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  // dichiaro il campo, ma NON lo uso prima di super()
  private readonly cfg: ConfigService;

  constructor(cfg: ConfigService) {
    // leggo dal parametro locale
    const url = cfg.get<string>('DATABASE_URL', '');
    const nodeEnv = cfg.get<string>('NODE_ENV', 'development');
    const wantQueryLog = cfg.get<string>('PRISMA_LOG_LEVEL') === 'query';

    // prima super()
    super({
      errorFormat: nodeEnv === 'production' ? 'minimal' : 'pretty',
      datasourceUrl: url, // Prisma v6
      log: wantQueryLog ? ['query', 'error', 'warn'] : ['error', 'warn'],
    });

    // poi posso usare this
    this.cfg = cfg;
  }

  async onModuleInit() {
    await this['$connect']();
  }
  async onModuleDestroy() {
    await this['$disconnect']();
  }

}
