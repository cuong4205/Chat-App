import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UsersService } from './users.service';
import { UsersKafkaController } from './users.kafka.controller';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { UserController } from './user.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [UsersService, KafkaProducerService],
  controllers: [UsersKafkaController, UserController],
  exports: [UsersService],
})
export class UsersModule {}
