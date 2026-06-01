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
var NotificationsKafkaController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsKafkaController = void 0;
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const notifications_service_1 = require("./notifications.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
let NotificationsKafkaController = NotificationsKafkaController_1 = class NotificationsKafkaController {
    constructor(svc) {
        this.svc = svc;
        this.logger = new common_1.Logger(NotificationsKafkaController_1.name);
    }
    async onVerify(p) {
        this.logger.debug(`email.verification → ${p.email}`);
        await this.svc.handleEmailVerification(p);
    }
    async onReset(p) {
        this.logger.debug(`email.reset → ${p.email}`);
        await this.svc.handlePasswordReset(p);
    }
    async onMsg(p) {
        this.logger.debug(`notify.msg → ${p.recipientId}`);
        await this.svc.handleNewMessage(p);
    }
    async onCreated(p) {
        this.logger.debug(`user.created → ${p.email}`);
        await this.svc.handleUserCreated(p);
    }
};
exports.NotificationsKafkaController = NotificationsKafkaController;
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.EMAIL_VERIFICATION),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationsKafkaController.prototype, "onVerify", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.EMAIL_PASSWORD_RESET),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationsKafkaController.prototype, "onReset", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.NOTIFY_NEW_MESSAGE),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationsKafkaController.prototype, "onMsg", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.USER_CREATED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationsKafkaController.prototype, "onCreated", null);
exports.NotificationsKafkaController = NotificationsKafkaController = NotificationsKafkaController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [notifications_service_1.NotificationsService])
], NotificationsKafkaController);
//# sourceMappingURL=notifications.kafka.controller.js.map