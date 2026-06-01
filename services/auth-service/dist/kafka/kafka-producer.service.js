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
var KafkaProducerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.KafkaProducerService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const kafkajs_1 = require("kafkajs");
let KafkaProducerService = KafkaProducerService_1 = class KafkaProducerService {
    cfg;
    logger = new common_1.Logger(KafkaProducerService_1.name);
    producer;
    connected = false;
    constructor(cfg) {
        this.cfg = cfg;
        const k = new kafkajs_1.Kafka({
            clientId: 'auth-service-events',
            brokers: cfg.get('KAFKA_BROKERS', 'localhost:9092').split(','),
            logLevel: kafkajs_1.logLevel.WARN,
            retry: { retries: 8 },
        });
        this.producer = k.producer({ allowAutoTopicCreation: true });
    }
    async onModuleInit() {
        try {
            await this.producer.connect();
            this.connected = true;
            this.logger.log('Kafka producer connected');
        }
        catch (e) {
            this.logger.warn(`Kafka unavailable: ${e.message}`);
        }
    }
    async onModuleDestroy() {
        if (this.connected)
            await this.producer.disconnect();
    }
    async emit(topic, payload) {
        if (!this.connected)
            return;
        try {
            await this.producer.send({
                topic,
                compression: kafkajs_1.CompressionTypes.GZIP,
                messages: [
                    {
                        key: payload.userId ?? payload.email ?? undefined,
                        value: JSON.stringify(payload),
                        timestamp: Date.now().toString(),
                    },
                ],
            });
        }
        catch (e) {
            this.logger.error(`Emit ${topic} failed: ${e.message}`);
        }
    }
};
exports.KafkaProducerService = KafkaProducerService;
exports.KafkaProducerService = KafkaProducerService = KafkaProducerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], KafkaProducerService);
//# sourceMappingURL=kafka-producer.service.js.map