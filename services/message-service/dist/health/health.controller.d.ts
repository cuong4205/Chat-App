import { HealthCheckService, TypeOrmHealthIndicator, MemoryHealthIndicator } from '@nestjs/terminus';
import { RedisService } from '../redis/redis.service';
export declare class HealthController {
    private h;
    private db;
    private mem;
    private redis;
    constructor(h: HealthCheckService, db: TypeOrmHealthIndicator, mem: MemoryHealthIndicator, redis: RedisService);
    check(): Promise<import("@nestjs/terminus").HealthCheckResult>;
}
