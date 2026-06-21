import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationsService } from './notifications.service';
import { KAFKA_TOPICS } from '../shared/events/kafka-topics';
@Controller()
export class NotificationsKafkaController {
  private readonly logger = new Logger(NotificationsKafkaController.name);
  constructor(private svc: NotificationsService) {}

  @EventPattern(KAFKA_TOPICS.EMAIL_VERIFICATION)
  async onVerify(@Payload() p: any) {
    this.logger.debug(`email.verification → ${p.email}`);
    await this.svc.handleEmailVerification(p);
  }

  @EventPattern(KAFKA_TOPICS.EMAIL_PASSWORD_RESET)
  async onReset(@Payload() p: any) {
    this.logger.debug(`email.reset → ${p.email}`);
    await this.svc.handlePasswordReset(p);
  }

  @EventPattern(KAFKA_TOPICS.NOTIFY_NEW_MESSAGE)
  async onMsg(@Payload() p: any) {
    this.logger.debug(`notify.msg → ${p.recipientId}`);
    await this.svc.handleNewMessage(p);
  }

  @EventPattern(KAFKA_TOPICS.USER_CREATED)
  async onCreated(@Payload() p: any) {
    this.logger.debug(`user.created → ${p.email}`);
    await this.svc.handleUserCreated(p);
  }
}
