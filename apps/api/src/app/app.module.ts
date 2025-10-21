import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from "@nestjs/config";
import { envValidationSchema } from "@config/validation";

function envFileFor(nodeEnv?: string) {
  switch (nodeEnv) {
    case 'staging': return '.env.staging';
    case 'production': return '.env.production';
    case 'development':
    default: return '.env.development';
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: envFileFor(process.env.NODE_ENV),
      validationSchema: envValidationSchema,
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
