import { Controller, Get } from '@nestjs/common';
import { HealthCheck, HealthCheckService, MemoryHealthIndicator } from '@nestjs/terminus';
@Controller('health')
export class HealthController {
  constructor(
    private h: HealthCheckService,
    private mem: MemoryHealthIndicator,
  ) {}
  @Get() @HealthCheck() check() {
    return this.h.check([() => this.mem.checkHeap('heap', 128 * 1024 * 1024)]);
  }
}
