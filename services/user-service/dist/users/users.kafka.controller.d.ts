import { UsersService } from './users.service';
export { UsersKafkaController };
declare class UsersKafkaController {
    private readonly svc;
    private readonly logger;
    constructor(svc: UsersService);
    findById(d: any): Promise<any>;
    findByEmail(d: any): Promise<{
        id: string;
        email: string;
        username: string;
        displayName: string;
        password: string;
        isEmailVerified: boolean;
        emailVerificationToken: string;
        passwordResetToken: string;
        passwordResetExpiry: Date;
        refreshTokenHash: string;
        status: string;
        lastSeen: Date;
        avatarUrl: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    create(d: any): Promise<any>;
    update(d: any): Promise<any>;
    updateStatus(d: any): Promise<{
        success: boolean;
    }>;
    setRefresh(d: any): Promise<{
        success: boolean;
    }>;
    verifyEmail(d: any): Promise<any>;
    search(d: any): Promise<import("./entities/user.entity").User[]>;
    setReset(d: any): Promise<{
        success: boolean;
    }>;
    resetPassword(d: any): Promise<any>;
    onPwChanged(d: any): Promise<void>;
    onSessionRevoked(d: any): Promise<void>;
}
