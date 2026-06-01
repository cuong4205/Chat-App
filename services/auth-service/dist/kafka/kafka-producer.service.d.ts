import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class KafkaProducerService implements OnModuleInit, OnModuleDestroy {
    private cfg;
    private readonly logger;
    private producer;
    private connected;
    constructor(cfg: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    emit(topic: string, payload: Record<string, any>): Promise<void>;
}
