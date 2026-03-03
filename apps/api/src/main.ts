import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as express from 'express';
import { join } from 'node:path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const cfg = app.get(ConfigService);

  const corsOrigin = cfg.get<string>('CORS_ORIGIN');
  if (corsOrigin) {
    app.enableCors({ origin: corsOrigin });
  }

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // API prefix
  app.setGlobalPrefix('api');

  const webRoot = join(__dirname, '..', 'web');

  // Rendi pubblica la cartella storage fisicamente
  app.use('/storage', express.static(join(process.cwd(), 'storage')));

  // Serve assets/static e SPA, ma NON toccare /api e /storage
  app.use((req, res, next) => {
    if (req.url.startsWith('/api') || req.url.startsWith('/storage')) return next();
    return express.static(webRoot)(req, res, next);
  });

  // SPA fallback: per le route React (es. /signin), manda index.html
  app.use((req, res, next) => {
    if (req.url.startsWith('/api') || req.url.startsWith('/storage')) return next();
    return res.sendFile(join(webRoot, 'index.html'));
  });

  const config = new DocumentBuilder().setTitle('API').setVersion('1.0').build();
  const document = SwaggerModule.createDocument(app, config);

  // Swagger sotto /api/docs (coerente col prefix)
  SwaggerModule.setup('api/docs', app, document);

  const port = cfg.get<number>('PORT') ?? 3000;

  // ✅ IMPORTANTISSIMO in container
  await app.listen(port, '0.0.0.0');

  console.log(`App listening on 0.0.0.0:${port} (NODE_ENV=${cfg.get('NODE_ENV')})`);
}
bootstrap().then();
