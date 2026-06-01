import { HealthCheckService, HttpHealthIndicator, MemoryHealthIndicator } from '@nestjs/terminus';
import { ConfigService } from '@nestjs/config';
export declare class HealthController {
    private h;
    private http;
    private mem;
    private cfg;
    constructor(h: HealthCheckService, http: HttpHealthIndicator, mem: MemoryHealthIndicator, cfg: ConfigService);
    check(): Promise<import("@nestjs/terminus").HealthCheckResult>;
}
