import { OnModuleInit } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ClientKafka } from '@nestjs/microservices';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RegisterDto, ResetPasswordDto } from './dto/auth.dto';
export declare class AuthService implements OnModuleInit {
    private readonly userClient;
    private readonly jwt;
    private readonly config;
    private readonly kafka;
    private readonly logger;
    constructor(userClient: ClientKafka, jwt: JwtService, config: ConfigService, kafka: KafkaProducerService);
    onModuleInit(): Promise<void>;
    register(dto: RegisterDto): Promise<{
        user: any;
        accessToken: string;
        refreshToken: string;
    }>;
    validateLocalUser(email: string, password: string): Promise<any>;
    login(user: any): Promise<{
        user: any;
        accessToken: string;
        refreshToken: string;
    }>;
    logout(userId: string): Promise<{
        message: string;
    }>;
    refreshTokens(userId: string, incoming: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
    validateJwtPayload(payload: {
        sub: string;
        email: string;
    }): Promise<any>;
    private generateTokens;
    private persistRefresh;
    private rpc;
    private sanitize;
}
