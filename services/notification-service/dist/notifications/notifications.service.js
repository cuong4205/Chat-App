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
var NotificationsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const mail_service_1 = require("../mail/mail.service");
const email_templates_1 = require("./templates/email.templates");
let NotificationsService = NotificationsService_1 = class NotificationsService {
    constructor(mail, cfg) {
        this.mail = mail;
        this.cfg = cfg;
        this.logger = new common_1.Logger(NotificationsService_1.name);
        this.fe = cfg.get('FRONTEND_URL', 'http://localhost');
    }
    async handleEmailVerification(p) {
        this.logger.log(`Verify email → ${p.email}`);
        await this.mail.send({
            to: p.email,
            subject: 'Verify your Chat App account',
            html: (0, email_templates_1.emailVerificationTemplate)(p.username, p.verificationUrl),
        });
    }
    async handlePasswordReset(p) {
        this.logger.log(`Reset email → ${p.email}`);
        await this.mail.send({
            to: p.email,
            subject: 'Reset your Chat App password',
            html: (0, email_templates_1.passwordResetTemplate)(p.username, p.resetUrl),
        });
    }
    async handleNewMessage(p) {
        if (!p.recipientEmail) {
            this.logger.warn(`[SKIP] missing recipientEmail for ${p.recipientId}`);
            return;
        }
        await this.mail.send({
            to: p.recipientEmail,
            subject: `New message from ${p.senderName || 'someone'}`,
            html: (0, email_templates_1.newMessageTemplate)(p.recipientName || p.recipientEmail, p.senderName || 'Someone', p.preview, `${this.fe}/chat/${p.roomId}`),
        });
    }
    async handleUserCreated(p) {
        await new Promise(r => setTimeout(r, 3000));
        await this.mail.send({
            to: p.email,
            subject: `Welcome to Chat App, ${p.username}!`,
            html: (0, email_templates_1.welcomeTemplate)(p.username, this.fe),
        });
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = NotificationsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [mail_service_1.MailService,
        config_1.ConfigService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map