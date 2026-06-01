import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { NotificationsKafkaController } from './notifications.kafka.controller';
import { MailService } from '../mail/mail.service';
@Module({
  providers: [NotificationsService, MailService],
  controllers: [NotificationsKafkaController],
})
export class NotificationsModule {}
