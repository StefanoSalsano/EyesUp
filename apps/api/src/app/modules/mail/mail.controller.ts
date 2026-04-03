import { Controller, Get, Query } from '@nestjs/common';
import { MailService } from './mail.service';

@Controller('mail')
export class MailController {
  constructor(private readonly mail: MailService) {}

  @Get('test')
  async test(@Query('to') to: string) {
    await this.mail.sendWelcome(to, 'prova', 'url');
    return { ok: true, message: `Email inviata a ${to}` };
  }

  @Get('test-req-reset')
  async testReqReset(@Query('to') to: string) {
    await this.mail.sendPasswordReset({
      to,
      resetUrl: 'urlr',
      appName: 'EyesUP',
      supportEmail: 'support',
      userFirstName: 'Pad',
      validityMinutes: 4000,
    });
    return { ok: true, message: `Email inviata a ${to}` };
  }
}
