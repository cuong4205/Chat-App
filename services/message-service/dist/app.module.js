"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const terminus_1 = require("@nestjs/terminus");
const room_entity_1 = require("./rooms/entities/room.entity");
const room_member_entity_1 = require("./rooms/entities/room-member.entity");
const message_entity_1 = require("./messages/entities/message.entity");
const rooms_module_1 = require("./rooms/rooms.module");
const messages_module_1 = require("./messages/messages.module");
const redis_service_1 = require("./redis/redis.service");
const health_controller_1 = require("./health/health.controller");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            typeorm_1.TypeOrmModule.forRootAsync({
                imports: [config_1.ConfigModule],
                inject: [config_1.ConfigService],
                useFactory: (c) => ({
                    type: 'postgres',
                    host: c.get('POSTGRES_HOST', 'localhost'),
                    port: c.get('POSTGRES_PORT', 5432),
                    username: c.get('POSTGRES_USER', 'chatuser'),
                    password: c.get('POSTGRES_PASSWORD', 'chatpassword'),
                    database: c.get('MESSAGE_DB', 'message_service_db'),
                    entities: [room_entity_1.Room, room_member_entity_1.RoomMember, message_entity_1.Message],
                    synchronize: true,
                    extra: { max: 10 },
                }),
            }),
            terminus_1.TerminusModule,
            rooms_module_1.RoomsModule,
            messages_module_1.MessagesModule,
        ],
        providers: [redis_service_1.RedisService],
        controllers: [health_controller_1.HealthController],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map