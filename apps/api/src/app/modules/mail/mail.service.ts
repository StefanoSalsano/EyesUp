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
}
