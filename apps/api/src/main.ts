import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from "./app/app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  const cfg = app.get(ConfigService);

  const corsOrigin = cfg.get<string>('CORS_ORIGIN');
  if (corsOrigin) {
    app.enableCors({ origin: corsOrigin });
  }


  const port = cfg.get<number>('PORT') ?? 3000;
  await app.listen(port);
  // facoltativo: logga a console per verifica rapida
  console.log(`API listening on http://localhost:${port} (NODE_ENV=${cfg.get('NODE_ENV')})`);
}
bootstrap();
