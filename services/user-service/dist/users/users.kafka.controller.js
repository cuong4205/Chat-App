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
var UsersKafkaController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersKafkaController = void 0;
const common_1 = require("@nestjs/common");
const microservices_1 = require("@nestjs/microservices");
const users_service_1 = require("./users.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
let UsersKafkaController = UsersKafkaController_1 = class UsersKafkaController {
    constructor(svc) {
        this.svc = svc;
        this.logger = new common_1.Logger(UsersKafkaController_1.name);
    }
    async findById(d) {
        const u = await this.svc.findById(d.id);
        return u ? this.svc.sanitize(u) : null;
    }
    async findByEmail(d) {
        return this.svc.findByEmail(d.email);
    }
    async create(d) {
        return this.svc.sanitize(await this.svc.create(d));
    }
    async update(d) {
        return this.svc.sanitize(await this.svc.update(d.id, d.dto));
    }
    async updateStatus(d) {
        await this.svc.updateStatus(d);
        return { success: true };
    }
    async setRefresh(d) {
        await this.svc.setRefreshToken(d);
        return { success: true };
    }
    async verifyEmail(d) {
        return this.svc.sanitize(await this.svc.verifyEmail(d.token));
    }
    async search(d) {
        return this.svc.search(d.query, d.excludeUserId);
    }
    async setReset(d) {
        await this.svc.setPasswordResetToken({ ...d, expiry: new Date(d.expiry) });
        return { success: true };
    }
    async resetPassword(d) {
        return this.svc.sanitize(await this.svc.resetPassword(d.token, d.hashedPassword));
    }
    async onPwChanged(d) {
        await this.svc.setRefreshToken({ userId: d.userId, hashedToken: null });
    }
    async onSessionRevoked(d) {
        console.log("Log out");
    }
};
exports.UsersKafkaController = UsersKafkaController;
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "findById", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_EMAIL),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "findByEmail", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_CREATE),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "create", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_UPDATE),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "update", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_UPDATE_STATUS),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "updateStatus", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_SET_REFRESH),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "setRefresh", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_VERIFY_EMAIL),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "verifyEmail", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_SEARCH),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "search", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_SET_RESET_TOKEN),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "setReset", null);
__decorate([
    (0, microservices_1.MessagePattern)(kafka_topics_1.MSG_PATTERNS.USER_RESET_PASSWORD),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "resetPassword", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.AUTH_PASSWORD_CHANGED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "onPwChanged", null);
__decorate([
    (0, microservices_1.EventPattern)(kafka_topics_1.KAFKA_TOPICS.AUTH_SESSION_REVOKED),
    __param(0, (0, microservices_1.Payload)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UsersKafkaController.prototype, "onSessionRevoked", null);
exports.UsersKafkaController = UsersKafkaController = UsersKafkaController_1 = __decorate([
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [users_service_1.UsersService])
], UsersKafkaController);
//# sourceMappingURL=users.kafka.controller.js.map