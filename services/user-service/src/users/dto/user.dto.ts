import { IsEmail,IsString,MinLength,MaxLength,IsOptional,IsUUID,Matches,IsEnum } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
   email: string;

  @IsString()
  @MinLength(3)
  @MaxLength(50)
  @Matches(/^[a-zA-Z0-9_]+$/)
  username: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  displayName: string;

  @IsString()
  password: string;

  @IsOptional()
  @IsString()
  emailVerificationToken?: string;
}
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  displayName?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsEnum(['online','offline','away'])
  status?: string;

  @IsOptional()
  @IsString()
  passwordResetToken?: string;

  @IsOptional()
  passwordResetExpiry?: Date;

  @IsOptional()
  @IsString()
  password?: string;
}
export class FindByIdDto    { @IsUUID()  id: string; }
export class FindByEmailDto { @IsEmail() email: string; }
export class SetRefreshTokenDto { @IsUUID() userId: string; @IsOptional() @IsString() hashedToken: string|null; }
export class UpdateStatusDto    { @IsUUID() userId: string; @IsEnum(['online','offline','away']) status: string; }
export class VerifyEmailDto     { @IsString() token: string; }
export class SearchUsersDto     { @IsString() query: string; @IsOptional() @IsUUID() excludeUserId?: string; }
export class SetPasswordResetTokenDto { @IsUUID() userId: string; @IsString() token: string; expiry: Date; }
