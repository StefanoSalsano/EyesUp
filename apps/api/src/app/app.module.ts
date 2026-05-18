import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { DbModule } from '@eyesup/db';
import { AuthModule } from './modules/auth/auth.module';
import { MailerModule } from '@nestjs-modules/mailer';
import { MailModule } from './modules/mail/mail.module';
import { join } from 'node:path';
import { registerHbsPartials } from './modules/mail/hbs.partials';
import { PatientsModule } from './modules/patients/patients.module';
import { ItemsModule } from './modules/items/items.module';
import { envConfig } from './config/env.config';
import { mailerConfig } from './config/mailer.config';
import { VisitsModule } from './modules/visits/visits.module';
import { DrugsModule } from './modules/drugs/drugs.module';
import { TreatmentsModule } from './modules/treatments/treatments.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { TreatmentTypesModule } from './modules/treatment-types/treatment-types.module';
import { AppointmentsModule } from './modules/appointments/appointments.module';
import { AuditModule } from './modules/audit/audit.module';
import { DiagnosticTypesModule } from './modules/diagnostic-types/diagnostic-types.module';
import { DiagnosticActivitiesModule } from './modules/diagnostic-activities/diagnostic-activities.module';

registerHbsPartials(join(process.cwd(), 'apps/api/src/app/modules/mail/templates'));

@Module({
  imports: [
    ConfigModule.forRoot(envConfig),
    MailerModule.forRoot(mailerConfig),
    DbModule,
    AuthModule,
    MailModule,
    PatientsModule,
    VisitsModule,
    ItemsModule,
    DrugsModule,
    TreatmentsModule,
    TreatmentTypesModule,
    AuditLogsModule,
    AppointmentsModule,
    AuditModule,
    DiagnosticTypesModule,
    DiagnosticActivitiesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
