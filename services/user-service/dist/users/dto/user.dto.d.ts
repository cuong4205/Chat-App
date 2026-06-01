export declare class CreateUserDto {
    email: string;
    username: string;
    displayName: string;
    password: string;
    emailVerificationToken?: string;
}
export declare class UpdateUserDto {
    displayName?: string;
    avatarUrl?: string;
    status?: string;
    passwordResetToken?: string;
    passwordResetExpiry?: Date;
    password?: string;
}
export declare class FindByIdDto {
    id: string;
}
export declare class FindByEmailDto {
    email: string;
}
export declare class SetRefreshTokenDto {
    userId: string;
    hashedToken: string | null;
}
export declare class UpdateStatusDto {
    userId: string;
    status: string;
}
export declare class VerifyEmailDto {
    token: string;
}
export declare class SearchUsersDto {
    query: string;
    excludeUserId?: string;
}
export declare class SetPasswordResetTokenDto {
    userId: string;
    token: string;
    expiry: Date;
}
