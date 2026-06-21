import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useWebSocketAdapter(new IoAdapter(app));

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'message-service',
        brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        retry: { retries: 10 },
      },
      consumer: {
        groupId: 'message-service-consumer',
        allowAutoTopicCreation: true,
      },
    },
  });

  const cfg = new DocumentBuilder().setTitle('Message Service').addBearerAuth().build();
  SwaggerModule.setup('api/messages/docs', app, SwaggerModule.createDocument(app, cfg));
  await app.startAllMicroservices();
  await app.listen(process.env.PORT || 3004, '0.0.0.0');
  console.log(`Message Service :${process.env.PORT || 3004}`);
}
bootstrap();
