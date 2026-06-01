import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TerminusModule } from '@nestjs/terminus';
import { NotificationsModule } from './notifications/notifications.module';
import { HealthController } from './health/health.controller';
@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), TerminusModule, NotificationsModule],
  controllers: [HealthController],
})
export class AppModule {}
