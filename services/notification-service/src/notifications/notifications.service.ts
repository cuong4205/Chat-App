import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service';
import {
  emailVerificationTemplate,
  newMessageTemplate,
  passwordResetTemplate,
  welcomeTemplate,
} from './templates/email.templates';
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly fe: string;
  constructor(
    private mail: MailService,
    private cfg: ConfigService,
  ) {
    this.fe = cfg.get('FRONTEND_URL', 'http://localhost');
  }
  async handleEmailVerification(p: { email: string; username: string; verificationUrl: string }) {
    this.logger.log(`Verify email → ${p.email}`);
    await this.mail.send({
      to: p.email,
      subject: 'Verify your Chat App account',
      html: emailVerificationTemplate(p.username, p.verificationUrl),
    });
  }

  async handlePasswordReset(p: { email: string; username: string; resetUrl: string }) {
    this.logger.log(`Reset email → ${p.email}`);
    await this.mail.send({
      to: p.email,
      subject: 'Reset your Chat App password',
      html: passwordResetTemplate(p.username, p.resetUrl),
    });
  }

  async handleNewMessage(p: {
    recipientId: string;
    recipientEmail?: string;
    recipientName?: string;
    senderId: string;
    senderName?: string;
    roomId: string;
    preview: string;
  }) {
    if (!p.recipientEmail) {
      this.logger.warn(`[SKIP] missing recipientEmail for ${p.recipientId}`);
      return;
    }
    await this.mail.send({
      to: p.recipientEmail,
      subject: `New message from ${p.senderName || 'someone'}`,
      html: newMessageTemplate(
        p.recipientName || p.recipientEmail,
        p.senderName || 'Someone',
        p.preview,
        `${this.fe}/chat/${p.roomId}`,
      ),
    });
  }
  async handleUserCreated(p: { email: string; username: string }) {
    await new Promise(r => setTimeout(r, 3000));
    await this.mail.send({
      to: p.email,
      subject: `Welcome to Chat App, ${p.username}!`,
      html: welcomeTemplate(p.username, this.fe),
    });
  }
}
