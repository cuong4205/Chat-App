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
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const microservices_1 = require("@nestjs/microservices");
const bcrypt = require("bcryptjs");
const uuid_1 = require("uuid");
const rxjs_1 = require("rxjs");
const user_sercive_1 = require("../constant/user.sercive");
const kafka_topics_1 = require("../shared/events/kafka-topics");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
let AuthService = AuthService_1 = class AuthService {
    userClient;
    jwt;
    config;
    kafka;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(userClient, jwt, config, kafka) {
        this.userClient = userClient;
        this.jwt = jwt;
        this.config = config;
        this.kafka = kafka;
    }
    async onModuleInit() {
        Object.values(kafka_topics_1.MSG_PATTERNS).forEach(p => this.userClient.subscribeToResponseOf(p));
        await this.userClient.connect();
        this.logger.log('Auth → user-service Kafka RPC ready');
    }
    async register(dto) {
        const existing = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_EMAIL, { email: dto.email });
        if (existing)
            throw new common_1.ConflictException('Email already registered');
        const hashedPassword = await bcrypt.hash(dto.password, 12);
        const verificationToken = (0, uuid_1.v4)();
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_CREATE, {
            ...dto,
            password: hashedPassword,
            emailVerificationToken: verificationToken,
        });
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.EMAIL_VERIFICATION, {
            email: user.email,
            username: user.username,
            token: verificationToken,
            verificationUrl: `${this.config.get('FRONTEND_URL', 'http://localhost')}/auth/verify-email?token=${verificationToken}`,
            timestamp: new Date().toISOString(),
        });
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.USER_CREATED, {
            userId: user.id,
            email: user.email,
            username: user.username,
            displayName: user.displayName,
            createdAt: new Date().toISOString(),
        });
        const tokens = await this.generateTokens(user.id, user.email, user.username);
        await this.persistRefresh(user.id, tokens.refreshToken);
        return { user, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken };
    }
    async validateLocalUser(email, password) {
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_EMAIL, { email });
        if (!user)
            throw new common_1.UnauthorizedException('Invalid credentials');
        if (!(await bcrypt.compare(password, user.password)))
            throw new common_1.UnauthorizedException('Invalid credentials');
        return user;
    }
    async login(user) {
        const tokens = await this.generateTokens(user.id, user.email, user.username);
        await this.persistRefresh(user.id, tokens.refreshToken);
        await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_UPDATE_STATUS, { userId: user.id, status: 'online' });
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.AUTH_SESSION_CREATED, {
            userId: user.id,
            sessionId: (0, uuid_1.v4)(),
            createdAt: new Date().toISOString(),
        });
        return {
            user: this.sanitize(user),
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        };
    }
    async logout(userId) {
        await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_SET_REFRESH, { userId, hashedToken: null });
        await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_UPDATE_STATUS, { userId, status: 'offline' });
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.AUTH_SESSION_REVOKED, {
            userId,
            reason: 'logout',
            revokedAt: new Date().toISOString(),
        });
        return { message: 'Logged out successfully' };
    }
    async refreshTokens(userId, incoming) {
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID, { id: userId });
        if (!user?.refreshTokenHash)
            throw new common_1.UnauthorizedException('No active session');
        if (!(await bcrypt.compare(incoming, user.refreshTokenHash)))
            throw new common_1.UnauthorizedException('Invalid refresh token');
        const tokens = await this.generateTokens(user.id, user.email, user.username);
        await this.persistRefresh(user.id, tokens.refreshToken);
        return tokens;
    }
    async verifyEmail(token) {
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_VERIFY_EMAIL, { token });
        if (!user)
            throw new common_1.BadRequestException('Invalid verification token');
        return { message: 'Email verified successfully' };
    }
    async forgotPassword(email) {
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_EMAIL, { email });
        if (!user)
            return { message: 'If that email exists, a reset link has been sent' };
        const token = (0, uuid_1.v4)();
        const expiry = new Date(Date.now() + 3600000);
        await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_SET_RESET_TOKEN, {
            userId: user.id,
            token,
            expiry: expiry.toISOString(),
        });
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.EMAIL_PASSWORD_RESET, {
            email: user.email,
            username: user.username,
            token,
            resetUrl: `${this.config.get('FRONTEND_URL', 'http://localhost')}/auth/reset-password?token=${token}`,
            timestamp: new Date().toISOString(),
        });
        return { message: 'If that email exists, a reset link has been sent' };
    }
    async resetPassword(dto) {
        const hashed = await bcrypt.hash(dto.newPassword, 12);
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_RESET_PASSWORD, {
            token: dto.token,
            hashedPassword: hashed,
        });
        if (!user)
            throw new common_1.BadRequestException('Invalid or expired reset token');
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.AUTH_PASSWORD_CHANGED, {
            userId: user.id,
            changedAt: new Date().toISOString(),
        });
        return { message: 'Password reset successfully' };
    }
    async validateJwtPayload(payload) {
        const user = await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_FIND_BY_ID, { id: payload.sub });
        if (!user)
            throw new common_1.UnauthorizedException();
        return this.sanitize(user);
    }
    async generateTokens(userId, email, username) {
        const payload = { sub: userId, email, username };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwt.signAsync(payload, {
                secret: this.config.get('JWT_SECRET'),
                expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
            }),
            this.jwt.signAsync(payload, {
                secret: this.config.get('JWT_REFRESH_SECRET'),
                expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
            }),
        ]);
        return { accessToken, refreshToken };
    }
    async persistRefresh(userId, raw) {
        await this.rpc(kafka_topics_1.MSG_PATTERNS.USER_SET_REFRESH, {
            userId,
            hashedToken: await bcrypt.hash(raw, 10),
        });
    }
    async rpc(pattern, payload) {
        return (0, rxjs_1.firstValueFrom)(this.userClient.send(pattern, payload).pipe((0, rxjs_1.timeout)(8000), (0, rxjs_1.catchError)(e => (0, rxjs_1.throwError)(() => new Error(`user-service RPC failed: ${e.message}`)))));
    }
    sanitize(u) {
        const { password, refreshTokenHash, emailVerificationToken, passwordResetToken, ...safe } = u;
        return safe;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(user_sercive_1.USER_SERVICE)),
    __metadata("design:paramtypes", [microservices_1.ClientKafka,
        jwt_1.JwtService,
        config_1.ConfigService,
        kafka_producer_service_1.KafkaProducerService])
], AuthService);
//# sourceMappingURL=auth.service.js.map