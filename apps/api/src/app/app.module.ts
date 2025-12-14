import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { envValidationSchema } from '@config/validation';
import { DbModule } from '@eyesup/db';
import { AuthModule } from './modules/auth/auth.module';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailModule } from './modules/mail/mail.module';
import { join } from 'node:path';
import { HandlebarsAdapter } from '@nestjs-modules/mailer/dist/adapters/handlebars.adapter';
import { registerHbsPartials } from './modules/mail/hbs.partials';
import { PatientsModule } from './modules/patients/patients.module';
import { ServeStaticModule } from '@nestjs/serve-static';

registerHbsPartials(join(process.cwd(), 'apps/api/src/app/modules/mail/templates'));

function envFileFor(nodeEnv?: string) {
  switch (nodeEnv) {
    case 'staging':
      return '.env.staging';
    case 'production':
      return '.env.production';
    case 'development':
    default:
      return '.env.development';
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: envFileFor(process.env.NODE_ENV),
      validationSchema: envValidationSchema,
    }),
    MailerModule.forRoot({
      transport: {
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT),
        secure: false,
        auth: {
          user: process.env.MAIL_USER,
          pass: process.env.MAIL_PASS,
        },
      },
      defaults: {
        from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
      },
      template: {
        dir: join(process.cwd(), 'apps/api/src/app/modules/mail/templates'),
        adapter: new HandlebarsAdapter(),
        options: { strict: true },
      },
    }),
    // Serve i file statici del frontend buildato
    ServeStaticModule.forRoot({
      // __dirname a runtime sarà dist/apps/api
      // .. = dist/apps → + 'web' = dist/apps/web
      rootPath: join(__dirname, '..', 'web'),
        exclude: ['/api', '/api/:path*'], // così le chiamate /api non vanno al FE
    }),
    DbModule,
    AuthModule,
    MailModule,
    PatientsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
