import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private readonly mailer: MailerService) {}

  async sendTestEmail(to: string) {
    await this.mailer.sendMail({
      to,
      subject: 'Test Email',
      text: 'Questa è una mail di prova da EyesUP',
    });
  }
}
