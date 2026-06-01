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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RoomsKafkaController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoomsKafkaController = void 0;
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const rooms_service_1 = require("./rooms.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
let RoomsKafkaController = RoomsKafkaController_1 = class RoomsKafkaController {
    constructor(svc) {
        this.svc = svc;
        this.logger = new common_1.Logger(RoomsKafkaController_1.name);
    }
    async somthing(userId) {
        return null;
    }
};
exports.RoomsKafkaController = RoomsKafkaController;
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.ROOM_CREATE_DIRECT),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], RoomsKafkaController.prototype, "somthing", null);
exports.RoomsKafkaController = RoomsKafkaController = RoomsKafkaController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [rooms_service_1.RoomsService])
], RoomsKafkaController);
//# sourceMappingURL=kafka.rooms.controller.js.map