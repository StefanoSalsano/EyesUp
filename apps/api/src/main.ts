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

  // App 'api' prefix
  app.setGlobalPrefix('api');

  const config = new DocumentBuilder()
    .setTitle('API')
    .setVersion('1.0')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document); // JSON: /docs-json

  const port = cfg.get<number>('PORT') ?? 3000;
  await app.listen(port);
  // facoltativo: logga a console per verifica rapida
  console.log(`API listening on http://localhost:${port} (NODE_ENV=${cfg.get('NODE_ENV')})`);
}
bootstrap().then();
