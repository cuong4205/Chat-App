import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'auth-service',
        brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        retry: { retries: 10 },
      },
      consumer: { groupId: 'auth-service-consumer', allowAutoTopicCreation: true },
      producer: { allowAutoTopicCreation: true },
    },
  });

  const cfg = new DocumentBuilder().setTitle('Auth Service').addBearerAuth().build();
  SwaggerModule.setup('api/auth/docs', app, SwaggerModule.createDocument(app, cfg));
  await app.startAllMicroservices();
  await app.listen(process.env.PORT || 3003, '0.0.0.0');
}
bootstrap();
