import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('UserService');
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');

  // CORS — allow all origins; Nginx handles restriction in production
  app.enableCors({
    origin: (_origin: string, callback: Function) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'Origin', 'X-Requested-With'],
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'user-service',
        brokers: (process.env.KAFKA_BROKERS || 'kafka:9092').split(','),
        retry: { retries: 10 },
      },
      consumer: { groupId: 'user-service-consumer', allowAutoTopicCreation: true },
      producer: { allowAutoTopicCreation: true },
    },
  });

  const cfg = new DocumentBuilder().setTitle('User Service').addBearerAuth().build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, cfg));

  await app.startAllMicroservices();
  const port = process.env.PORT || 3002;
  await app.listen(port);
  logger.log(`User Service running on :${port}`);
}
bootstrap();
