import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, Producer, CompressionTypes, logLevel } from 'kafkajs';
@Injectable()
export class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(KafkaProducerService.name);
  private producer: Producer;
  private connected = false;
  constructor(private cfg: ConfigService) {
    const k = new Kafka({
      clientId: 'message-service-producer',
      brokers: cfg.get<string>('KAFKA_BROKERS', 'localhost:9092').split(','),
      logLevel: logLevel.WARN,
      retry: { retries: 8 },
    });
    this.producer = k.producer({ allowAutoTopicCreation: true });
  }
  async onModuleInit() {
    try {
      await this.producer.connect();
      this.connected = true;
      this.logger.log('Kafka connected');
    } catch (e: any) {
      this.logger.warn(`Kafka unavailable: ${e.message}`);
    }
  }
  async onModuleDestroy() {
    if (this.connected) await this.producer.disconnect();
  }
  async emit(topic: string, payload: Record<string, any>): Promise<void> {
    if (!this.connected) return;
    try {
      await this.producer.send({
        topic,
        compression: CompressionTypes.GZIP,
        messages: [
          {
            key: payload.roomId ?? payload.userId ?? undefined,
            value: JSON.stringify(payload),
            timestamp: Date.now().toString(),
          },
        ],
      });
    } catch (e: any) {
      this.logger.error(`Emit ${topic}: ${e.message}`);
    }
  }
}
