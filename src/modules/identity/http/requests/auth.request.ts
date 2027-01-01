import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';
import { NormalizeEmail, Trim } from '../../../../shared/http/transforms.js';

export class LoginRequest {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string;

  /** Says nothing about the length rule, which would help somebody who is guessing. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  password: string;
}

export class RegisterRequest {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  full_name: string;
}

export class ChangePasswordRequest {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  current_password: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  new_password: string;
}
