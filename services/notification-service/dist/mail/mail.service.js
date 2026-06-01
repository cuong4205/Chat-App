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
var MailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = require("nodemailer");
let MailService = MailService_1 = class MailService {
    constructor(cfg) {
        this.cfg = cfg;
        this.logger = new common_1.Logger(MailService_1.name);
        this.ready = false;
    }
    onModuleInit() {
        this.transporter = nodemailer.createTransport({
            host: this.cfg.get('SMTP_HOST', 'smtp.gmail.com'),
            port: this.cfg.get('SMTP_PORT', 587),
            secure: this.cfg.get('SMTP_SECURE') === 'true',
            auth: { user: this.cfg.get('SMTP_USER'), pass: this.cfg.get('SMTP_PASS') },
            pool: true,
            maxConnections: 5,
        });
        this.transporter
            .verify()
            .then(() => {
            this.ready = true;
            this.logger.log('SMTP ready ✓');
        })
            .catch((e) => this.logger.warn(`SMTP not ready: ${e.message}`));
    }
    async send(opts) {
        if (!this.ready) {
            this.logger.warn(`[SKIP] SMTP not ready — drop to ${opts.to}`);
            return;
        }
        const from = this.cfg.get('SMTP_FROM', '"Chat App" <noreply@chatapp.com>');
        for (let i = 1; i <= 3; i++) {
            try {
                const info = await this.transporter.sendMail({ from, ...opts });
                this.logger.log(`Email → ${opts.to} (${info.messageId})`);
                return;
            }
            catch (e) {
                this.logger.error(`Attempt ${i}/3 failed for ${opts.to}: ${e.message}`);
                if (i < 3)
                    await new Promise(r => setTimeout(r, i * 1000));
            }
        }
    }
};
exports.MailService = MailService;
exports.MailService = MailService = MailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MailService);
//# sourceMappingURL=mail.service.js.map