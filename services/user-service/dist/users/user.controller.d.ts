import { UsersService } from './users.service';
export declare class UserController {
    private readonly svc;
    constructor(svc: UsersService);
    findByEmail(email: string): Promise<{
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
    search(query: string): Promise<import("./entities/user.entity").User[]>;
}
