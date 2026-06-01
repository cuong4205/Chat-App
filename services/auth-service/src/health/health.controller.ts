import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  HttpHealthIndicator,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
@Controller('health')
export class HealthController {
  constructor(
    private h: HealthCheckService,
    private http: HttpHealthIndicator,
    private mem: MemoryHealthIndicator,
    private cfg: ConfigService,
  ) {}
  @Get() @HealthCheck() check() {
    return this.h.check([
      () =>
        this.http.pingCheck(
          'user-service',
          `${this.cfg.get('USER_SERVICE_URL', 'http://user-service:3002')}/health`,
        ),
      () => this.mem.checkHeap('heap', 256 * 1024 * 1024),
    ]);
  }
}
