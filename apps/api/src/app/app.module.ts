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
import { ItemsModule } from './modules/items/items.module';

registerHbsPartials(join(process.cwd(), 'apps/api/src/app/modules/mail/templates'));

function envFileFor(nodeEnv?: string) {
  switch (nodeEnv) {
    case 'staging':
      return '.env.staging';
    case 'production':
      return '.env.production';
    case 'preview':
      return '.env.preview';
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
    DbModule,
    AuthModule,
    MailModule,
    PatientsModule,
    ItemsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
