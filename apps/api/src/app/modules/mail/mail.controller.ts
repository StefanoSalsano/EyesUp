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
}
