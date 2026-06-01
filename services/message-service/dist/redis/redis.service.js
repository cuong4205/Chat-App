"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var RedisService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const redis_1 = require("redis");
let RedisService = RedisService_1 = class RedisService {
    constructor(cfg) {
        this.cfg = cfg;
        this.logger = new common_1.Logger(RedisService_1.name);
        this.connected = false;
        this.client = (0, redis_1.createClient)({
            socket: { host: cfg.get('REDIS_HOST', 'redis'), port: cfg.get('REDIS_PORT', 6379) },
            password: cfg.get('REDIS_PASSWORD'),
        });
        this.client.on('error', (e) => this.logger.error(`Redis: ${e.message}`));
    }
    async onModuleInit() {
        try {
            await this.client.connect();
            this.connected = true;
            this.logger.log('Redis connected');
        }
        catch (e) {
            this.logger.warn(`Redis unavailable: ${e.message}`);
        }
    }
    async onModuleDestroy() {
        if (this.connected)
            await this.client.quit();
    }
    async get(key) {
        if (!this.connected)
            return null;
        try {
            const r = await this.client.get(key);
            return r ? JSON.parse(r) : null;
        }
        catch {
            return null;
        }
    }
    async set(key, value, ttl = 60) {
        if (!this.connected)
            return;
        try {
            await this.client.set(key, JSON.stringify(value), { EX: ttl });
        }
        catch { }
    }
    async del(...keys) {
        if (!this.connected || !keys.length)
            return;
        try {
            await this.client.del(keys);
        }
        catch { }
    }
    async delPattern(p) {
        if (!this.connected)
            return;
        try {
            const k = await this.client.keys(p);
            if (k.length)
                await this.client.del(k);
        }
        catch { }
    }
    isConnected() {
        return this.connected;
    }
};
exports.RedisService = RedisService;
exports.RedisService = RedisService = RedisService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], RedisService);
//# sourceMappingURL=redis.service.js.map