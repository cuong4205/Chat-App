import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
async function bootstrap() {
  const logger = new Logger('NotificationService');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.setGlobalPrefix('api');
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'notification-service',
        brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        retry: { retries: 10 },
      },
      consumer: {
        groupId: 'notification-service-consumer',
        allowAutoTopicCreation: true,
        fromBeginning: false,
      },
    },
  });
  const cfg = new DocumentBuilder().setTitle('Notification Service').addBearerAuth().build();
  SwaggerModule.setup('api/notifications/docs', app, SwaggerModule.createDocument(app, cfg));
  await app.startAllMicroservices();
  await app.listen(process.env.PORT || 3005, '0.0.0.0');
  logger.log(`Notification Service :${process.env.PORT || 3005}`);
}
bootstrap();
