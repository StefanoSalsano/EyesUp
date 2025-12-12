import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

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
