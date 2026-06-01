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
var UsersService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("./entities/user.entity");
const kafka_producer_service_1 = require("../kafka/kafka-producer.service");
const kafka_topics_1 = require("../shared/events/kafka-topics");
let UsersService = UsersService_1 = class UsersService {
    constructor(repo, kafka) {
        this.repo = repo;
        this.kafka = kafka;
        this.logger = new common_1.Logger(UsersService_1.name);
    }
    async create(dto) {
        if (await this.repo.findOne({ where: { email: dto.email } }))
            throw new common_1.ConflictException('Email already registered');
        if (await this.repo.findOne({ where: { username: dto.username } }))
            throw new common_1.ConflictException('Username taken');
        const user = this.repo.create({ ...dto, status: 'offline' });
        return this.repo.save(user);
    }
    async update(id, dto) {
        await this.assertExists(id);
        await this.repo.update(id, { ...dto });
        const updated = await this.findByIdOrFail(id);
        await this.kafka.emit(kafka_topics_1.KAFKA_TOPICS.USER_UPDATED, { userId: id, changes: dto, updatedAt: new Date().toISOString() });
        return updated;
    }
    async setRefreshToken(dto) {
        await this.repo.update(dto.userId, { refreshTokenHash: dto.hashedToken ?? null });
    }
    async updateStatus(dto) {
        await this.repo.update(dto.userId, { status: dto.status, lastSeen: new Date() });
    }
    async verifyEmail(token) {
        const user = await this.repo.findOne({ where: { emailVerificationToken: token } });
        if (!user)
            throw new common_1.NotFoundException('Invalid verification token');
        await this.repo.update(user.id, { isEmailVerified: true, emailVerificationToken: null });
        return this.findByIdOrFail(user.id);
    }
    async setPasswordResetToken(dto) {
        await this.repo.update(dto.userId, { passwordResetToken: dto.token, passwordResetExpiry: dto.expiry });
    }
    async resetPassword(token, hashedPassword) {
        const user = await this.repo.findOne({ where: { passwordResetToken: token } });
        if (!user)
            throw new common_1.NotFoundException('Invalid reset token');
        if (user.passwordResetExpiry && user.passwordResetExpiry < new Date())
            throw new common_1.ConflictException('Token expired');
        await this.repo.update(user.id, {
            password: hashedPassword,
            passwordResetToken: null,
            passwordResetExpiry: null,
            refreshTokenHash: null
        });
        return await this.findByIdOrFail(user.id);
    }
    async findById(id) {
        return await this.repo.findOne({ where: { id } });
    }
    async findByIdOrFail(id) {
        const u = await this.repo.findOne({ where: { id } });
        if (!u)
            throw new common_1.NotFoundException();
        return u;
    }
    async findByEmail(email) {
        const user = await this.repo.findOne({ where: { email } });
        if (!user)
            return null;
        return { ...user };
    }
    async findByUsername(u) { return this.repo.findOne({ where: { username: u } }); }
    async search(query, excludeUserId) {
        const r = await this.repo.find({
            where: [
                { username: (0, typeorm_2.ILike)(`%${query}%`) },
                { displayName: (0, typeorm_2.ILike)(`%${query}%`) }
            ],
            take: 20,
            select: ['id', 'username', 'displayName', 'avatarUrl', 'status', 'isEmailVerified']
        });
        return excludeUserId ? r.filter(u => u.id !== excludeUserId) : r;
    }
    sanitize(user) {
        const { password, refreshTokenHash, emailVerificationToken, passwordResetToken, ...safe } = user;
        return safe;
    }
    async assertExists(id) {
        if (!(await this.repo.findOne({ where: { id }, select: ['id'] })))
            throw new common_1.NotFoundException();
    }
};
exports.UsersService = UsersService;
exports.UsersService = UsersService = UsersService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        kafka_producer_service_1.KafkaProducerService])
], UsersService);
//# sourceMappingURL=users.service.js.map