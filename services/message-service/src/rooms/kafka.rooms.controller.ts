import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload, EventPattern } from '@nestjs/microservices';
import { RoomsService } from './rooms.service';
import { MSG_PATTERNS, KAFKA_TOPICS } from '../shared/events/kafka-topics';

export { RoomsKafkaController };

@Controller()
class RoomsKafkaController {
  private readonly logger = new Logger(RoomsKafkaController.name);
  constructor(private readonly svc: RoomsService) {}

  @MessagePattern(MSG_PATTERNS.ROOM_CREATE_DIRECT)
  async somthing(@Payload() userId: string) {
    return null;
  }
}
