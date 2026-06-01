import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
export declare class RedisService implements OnModuleInit, OnModuleDestroy {
    private cfg;
    private readonly logger;
    client: any;
    private connected;
    constructor(cfg: ConfigService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    get<T>(key: string): Promise<T | null>;
    set(key: string, value: unknown, ttl?: number): Promise<void>;
    del(...keys: string[]): Promise<void>;
    delPattern(p: string): Promise<void>;
    isConnected(): boolean;
}
