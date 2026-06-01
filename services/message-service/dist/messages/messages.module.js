"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const message_entity_1 = require("./entities/message.entity");
const messages_service_1 = require("./messages.service");
const messages_controller_1 = require("./messages.controller");
const rooms_module_1 = require("../rooms/rooms.module");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
const redis_service_1 = require("../redis/redis.service");
const chat_gateway_1 = require("../gateway/chat.gateway");
const kafka_consumer_controller_1 = require("../kafka/kafka-consumer.controller");
const microservices_1 = require("@nestjs/microservices");
const const_1 = require("../shared/const");
let MessagesModule = class MessagesModule {
};
exports.MessagesModule = MessagesModule;
exports.MessagesModule = MessagesModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([message_entity_1.Message]),
            rooms_module_1.RoomsModule,
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (c) => ({
                    secret: c.get('JWT_SECRET'),
                    signOptions: { expiresIn: '15m' },
                }),
            }),
            microservices_1.ClientsModule.registerAsync([
                {
                    name: const_1.USER_SERVICE_CLIENT,
                    imports: [config_1.ConfigModule],
                    inject: [config_1.ConfigService],
                    useFactory: (c) => ({
                        transport: microservices_1.Transport.KAFKA,
                        options: {
                            client: {
                                clientId: 'message-service-user-rpc',
                                brokers: c.get('KAFKA_BROKERS', 'kafka:9092').split(','),
                                retry: { retries: 8, initialRetryTime: 300 },
                            },
                            consumer: { groupId: 'message-service-user-rpc-reply' },
                            producer: { allowAutoTopicCreation: true },
                        },
                    }),
                },
            ]),
        ],
        providers: [messages_service_1.MessagesService, kafka_producer_service_1.KafkaProducerService, redis_service_1.RedisService, chat_gateway_1.ChatGateway],
        controllers: [messages_controller_1.MessagesController, kafka_consumer_controller_1.MessagesKafkaController],
        exports: [messages_service_1.MessagesService],
    })
], MessagesModule);
//# sourceMappingURL=messages.module.js.map