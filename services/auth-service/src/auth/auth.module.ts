import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { JwtRefreshStrategy } from './strategies/jwt-refresh.strategy';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { USER_SERVICE } from 'src/constant/user.sercive';

@Module({
  imports: [
    ConfigModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (c: ConfigService) => ({
        secret: c.get('JWT_SECRET'),
        signOptions: { expiresIn: c.get('JWT_EXPIRES_IN', '15m') },
      }),
    }),
    ClientsModule.registerAsync([
      {
        name: USER_SERVICE,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (c: ConfigService) => ({
          transport: Transport.KAFKA,
          options: {
            client: {
              clientId: 'auth-rpc',
              brokers: c.get<string>('KAFKA_BROKERS', 'localhost:9092').split(','),
              retry: { retries: 10 },
            },
            consumer: { groupId: 'auth-service-rpc-reply' },
            producer: { allowAutoTopicCreation: true },
          },
        }),
      },
    ]),
  ],
  providers: [AuthService, JwtStrategy, LocalStrategy, JwtRefreshStrategy, KafkaProducerService],
  controllers: [AuthController],
  exports: [AuthService, JwtModule],
})
export class AuthModule {}
