import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TerminusModule } from '@nestjs/terminus';
import { UsersModule } from './users/users.module';
import { HealthController } from './health/health.controller';
import { User } from './users/entities/user.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule], inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        type:'postgres', host:cfg.get('POSTGRES_HOST','localhost'),
        port:cfg.get<number>('POSTGRES_PORT',5432), username:cfg.get('POSTGRES_USER','chatuser'),
        password:cfg.get('POSTGRES_PASSWORD','chatpassword'), database:cfg.get('USER_DB','user_service_db'),
        entities:[User], synchronize:true, extra:{max:10},
      }),
    }),
    TerminusModule, UsersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
