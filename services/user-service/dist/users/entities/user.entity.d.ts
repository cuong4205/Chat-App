export declare class User {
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
}
