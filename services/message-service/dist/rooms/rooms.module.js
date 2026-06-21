"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const microservices_1 = require("@nestjs/microservices");
const room_entity_1 = require("./entities/room.entity");
const room_member_entity_1 = require("./entities/room-member.entity");
const rooms_service_1 = require("./rooms.service");
const rooms_controller_1 = require("./rooms.controller");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
const redis_service_1 = require("../redis/redis.service");
let RoomsModule = class RoomsModule {
};
exports.RoomsModule = RoomsModule;
exports.RoomsModule = RoomsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([room_entity_1.Room, room_member_entity_1.RoomMember]),
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (c) => ({ secret: c.get('JWT_SECRET') }),
            }),
            microservices_1.ClientsModule.registerAsync([
                {
                    name: rooms_service_1.ROOMS_USER_CLIENT,
                    imports: [config_1.ConfigModule],
                    inject: [config_1.ConfigService],
                    useFactory: (c) => ({
                        transport: microservices_1.Transport.KAFKA,
                        options: {
                            client: {
                                clientId: 'message-service-rooms-user-rpc',
                                brokers: c.get('KAFKA_BROKERS', 'kafka:9092').split(','),
                                retry: { retries: 8 },
                            },
                            consumer: { groupId: 'message-service-rooms-user-rpc-reply' },
                            producer: { allowAutoTopicCreation: true },
                        },
                    }),
                },
            ]),
        ],
        providers: [rooms_service_1.RoomsService, kafka_producer_service_1.KafkaProducerService, redis_service_1.RedisService],
        controllers: [rooms_controller_1.RoomsController],
        exports: [rooms_service_1.RoomsService],
    })
], RoomsModule);
//# sourceMappingURL=rooms.module.js.map