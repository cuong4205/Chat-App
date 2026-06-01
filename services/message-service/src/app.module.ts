import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TerminusModule } from '@nestjs/terminus';
import { Room } from './rooms/entities/room.entity';
import { RoomMember } from './rooms/entities/room-member.entity';
import { Message } from './messages/entities/message.entity';
import { RoomsModule } from './rooms/rooms.module';
import { MessagesModule } from './messages/messages.module';
import { RedisService } from './redis/redis.service';
import { HealthController } from './health/health.controller';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        type: 'postgres',
        host: c.get('POSTGRES_HOST', 'localhost'),
        port: c.get<number>('POSTGRES_PORT', 5432),
        username: c.get('POSTGRES_USER', 'chatuser'),
        password: c.get('POSTGRES_PASSWORD', 'chatpassword'),
        database: c.get('MESSAGE_DB', 'message_service_db'),
        entities: [Room, RoomMember, Message],
        synchronize: true,
        extra: { max: 10 },
      }),
    }),
    TerminusModule,
    RoomsModule,
    MessagesModule,
  ],
  providers: [RedisService],
  controllers: [HealthController],
})
export class AppModule {}
