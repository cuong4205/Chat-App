import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableCors({ origin: process.env.FRONTEND_URL || '*', credentials: true });
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: { clientId:'user-service', brokers:(process.env.KAFKA_BROKERS||'localhost:9092').split(','), retry:{retries:10} },
      consumer: { groupId:'user-service-consumer', allowAutoTopicCreation:true },
      producer: { allowAutoTopicCreation:true },
    },
  });
  await app.startAllMicroservices();
  await app.listen(process.env.PORT||3002, '0.0.0.0');
  console.log(`User Service running on :${process.env.PORT||3002}`);
}
bootstrap();
