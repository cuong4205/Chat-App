import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter: any;
  private ready = false;
  constructor(private cfg: ConfigService) {}
  onModuleInit() {
    this.transporter = nodemailer.createTransport({
      host: this.cfg.get('SMTP_HOST', 'smtp.gmail.com'),
      port: this.cfg.get<number>('SMTP_PORT', 587),
      secure: this.cfg.get('SMTP_SECURE') === 'true',
      auth: { user: this.cfg.get('SMTP_USER'), pass: this.cfg.get('SMTP_PASS') },
      pool: true,
      maxConnections: 5,
    });
    this.transporter
      .verify()
      .then(() => {
        this.ready = true;
        this.logger.log('SMTP ready ✓');
      })
      .catch((e: any) => this.logger.warn(`SMTP not ready: ${e.message}`));
  }

  async send(opts: { to: string; subject: string; html: string }): Promise<void> {
    if (!this.ready) {
      this.logger.warn(`[SKIP] SMTP not ready — drop to ${opts.to}`);
      return;
    }
    const from = this.cfg.get('SMTP_FROM', '"Chat App" <noreply@chatapp.com>');
    for (let i = 1; i <= 3; i++) {
      try {
        const info = await this.transporter.sendMail({ from, ...opts });
        this.logger.log(`Email → ${opts.to} (${info.messageId})`);
        return;
      } catch (e: any) {
        this.logger.error(`Attempt ${i}/3 failed for ${opts.to}: ${e.message}`);
        if (i < 3) await new Promise(r => setTimeout(r, i * 1000));
      }
    }
  }
}
