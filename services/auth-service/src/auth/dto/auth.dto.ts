import { IsEmail,IsString,MinLength,MaxLength,Matches,IsOptional,IsUUID } from 'class-validator';
export class RegisterDto {
  @IsEmail() email: string;
  @IsString() @MinLength(3) @MaxLength(50) @Matches(/^[a-zA-Z0-9_]+$/) 
  username: string;

  @IsString() @MinLength(2) @MaxLength(100) 
  displayName: string;

  @IsString() @MinLength(8) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
  password: string;
}

export class LoginDto { @IsEmail() email: string; @IsString() password: string; }
export class RefreshTokenDto { @IsUUID() userId: string; @IsString() refreshToken: string; }
export class ForgotPasswordDto { @IsEmail() email: string; }

export class ResetPasswordDto {
  @IsString() token: string;
  @IsString() @MinLength(8) @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/) newPassword: string;
}
