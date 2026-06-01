import { Controller,Get } from '@nestjs/common';
import { HealthCheck,HealthCheckService,TypeOrmHealthIndicator } from '@nestjs/terminus';
@Controller('health')
export class HealthController {
  constructor(private h: HealthCheckService, private db: TypeOrmHealthIndicator) {}
  @Get() @HealthCheck() check() { return this.h.check([()=>this.db.pingCheck('postgres')]); }
}
