import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('AuthService');
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');

  // CORS — allow requests from any origin when behind Nginx
  // Nginx handles CORS headers; this is a safety fallback for direct access
  app.enableCors({
    origin: (origin: string, callback: Function) => {
      // Allow requests with no origin (mobile apps, curl, Postman)
      // or any origin — Nginx is the CORS gatekeeper in production
      callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'Origin', 'X-Requested-With'],
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: 'auth-service',
        brokers: (process.env.KAFKA_BROKERS || 'kafka:9092').split(','),
        retry: { retries: 10 },
      },
      consumer: { groupId: 'auth-service-consumer', allowAutoTopicCreation: true },
      producer: { allowAutoTopicCreation: true },
    },
  });

  const cfg = new DocumentBuilder().setTitle('Auth Service').addBearerAuth().build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, cfg));

  await app.startAllMicroservices();
  const port = process.env.PORT || 3003;
  await app.listen(port);
  logger.log(`Auth Service running on :${port}`);
}
bootstrap();
