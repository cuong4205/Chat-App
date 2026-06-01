import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Message } from './entities/message.entity';
import { MessagesService } from './messages.service';
import { MessagesController } from './messages.controller';
import { RoomsModule } from '../rooms/rooms.module';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';
import { ChatGateway } from '../gateway/chat.gateway';
import { MessagesKafkaController } from '../kafka/kafka-consumer.controller';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { USER_SERVICE_CLIENT } from 'src/shared/const';

@Module({
  imports: [
    TypeOrmModule.forFeature([Message]),
    RoomsModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: USER_SERVICE_CLIENT,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'message-service-user-rpc',
              brokers: c.get<string>('KAFKA_BROKERS', 'kafka:9092').split(','),
              retry: { retries: 8, initialRetryTime: 300 },
            },
            consumer: { groupId: 'message-service-user-rpc-reply' },
            producer: { allowAutoTopicCreation: true },
          },
        }),
      },
    ]),
  ],
  providers: [MessagesService, KafkaProducerService, RedisService, ChatGateway],
  controllers: [MessagesController, MessagesKafkaController],
  exports: [MessagesService],
})
export class MessagesModule {}
