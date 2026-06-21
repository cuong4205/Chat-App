import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Room } from './entities/room.entity';
import { RoomMember } from './entities/room-member.entity';
import { RoomsService, ROOMS_USER_CLIENT } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Room, RoomMember]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({ secret: c.get<string>('JWT_SECRET') }),
    }),
    // Kafka RPC client → user-service for enriching member profiles
    ClientsModule.registerAsync([
      {
        name: ROOMS_USER_CLIENT,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'message-service-rooms-user-rpc',
              brokers: c.get<string>('KAFKA_BROKERS', 'kafka:9092').split(','),
              retry: { retries: 8 },
            },
            consumer: { groupId: 'message-service-rooms-user-rpc-reply' },
            producer: { allowAutoTopicCreation: true },
          },
        }),
      },
    ]),
  ],
  providers: [RoomsService, KafkaProducerService, RedisService],
  controllers: [RoomsController],
  exports: [RoomsService],
})
export class RoomsModule {}
