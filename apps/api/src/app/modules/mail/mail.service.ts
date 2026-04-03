import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private readonly mailer: MailerService) {}

  private baseContext = {
    appName: process.env.APP_NAME ?? 'EyesUP',
    appUrl: process.env.APP_URL ?? 'http://localhost:4200',
    year: new Date().getFullYear(),
  };

  async sendWelcome(to: string, name: string, confirmUrl: string) {
    await this.mailer.sendMail({
      to,
      subject: 'Benvenuto su EyesUP',
      template: 'welcome',
      context: { ...this.baseContext, name, confirmUrl },
    });
  }

  async sendPasswordReset(params: {
    to: string;
    resetUrl: string;
    appName: string;
    validityMinutes: number;
    userFirstName?: string | null;
    supportEmail: string;
  }) {
    const { to, resetUrl, appName, validityMinutes, userFirstName, supportEmail } = params;

    await this.mailer.sendMail({
      to,
      subject: `[${appName}] Reimposta la tua password`,
      template: 'auth/reset-password',
      context: {
        appName,
        userEmail: to,
        userFirstName: userFirstName ?? '',
        resetUrl,
        validityMinutes,
        supportEmail,
        year: new Date().getFullYear(),
      },
    });
  }

  async sendEmailChangeConfirmation(params: {
    to: string;
    newEmail: string;
    confirmUrl: string;
    appName: string;
    validityMinutes: number;
    userFirstName?: string | null;
    supportEmail: string;
  }) {
    const { to, newEmail, confirmUrl, appName, validityMinutes, userFirstName, supportEmail } = params;

    await this.mailer.sendMail({
      to,
      subject: `[${appName}] Conferma il tuo nuovo indirizzo email`,
      template: 'auth/email-change',
      context: {
        appName,
        newEmail,
        confirmUrl,
        validityMinutes,
        userFirstName: userFirstName ?? 'Utente',
        supportEmail,
        year: new Date().getFullYear(),
      },
    });
  }
}

