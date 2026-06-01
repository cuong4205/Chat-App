import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  client: any;
  private connected = false;
  constructor(private cfg: ConfigService) {
    this.client = createClient({
      socket: { host: cfg.get('REDIS_HOST', 'redis'), port: cfg.get<number>('REDIS_PORT', 6379) },
      password: cfg.get('REDIS_PASSWORD'),
    });
    this.client.on('error', (e: any) => this.logger.error(`Redis: ${e.message}`));
  }
  async onModuleInit() {
    try {
      await this.client.connect();
      this.connected = true;
      this.logger.log('Redis connected');
    } catch (e: any) {
      this.logger.warn(`Redis unavailable: ${e.message}`);
    }
  }
  async onModuleDestroy() {
    if (this.connected) await this.client.quit();
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.connected) return null;
    try {
      const r = await this.client.get(key);
      return r ? JSON.parse(r) : null;
    } catch {
      return null;
    }
  }
  async set(key: string, value: unknown, ttl = 60): Promise<void> {
    if (!this.connected) return;
    try {
      await this.client.set(key, JSON.stringify(value), { EX: ttl });
    } catch {}
  }
  async del(...keys: string[]): Promise<void> {
    if (!this.connected || !keys.length) return;
    try {
      await this.client.del(keys);
    } catch {}
  }
  async delPattern(p: string): Promise<void> {
    if (!this.connected) return;
    try {
      const k = await this.client.keys(p);
      if (k.length) await this.client.del(k);
    } catch {}
  }
  isConnected() {
    return this.connected;
  }
}
