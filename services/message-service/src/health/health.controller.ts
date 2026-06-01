import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
  HealthIndicatorResult,
} from '@nestjs/terminus';
import { RedisService } from '../redis/redis.service';
@Controller('health')
export class HealthController {
  constructor(
    private h: HealthCheckService,
    private db: TypeOrmHealthIndicator,
    private mem: MemoryHealthIndicator,
    private redis: RedisService,
  ) {}
  @Get() @HealthCheck() check() {
    return this.h.check([
      () => this.db.pingCheck('postgres'),
      () => this.mem.checkHeap('heap', 256 * 1024 * 1024),
      (): HealthIndicatorResult => ({
        redis: { status: this.redis.isConnected() ? 'up' : 'down' },
      }),
    ]);
  }
}
