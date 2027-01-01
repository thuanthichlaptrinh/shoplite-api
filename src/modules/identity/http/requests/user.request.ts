import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { LockVersionRequest } from '../../../../shared/http/lock-version.request.js';
import { PaginationRequest } from '../../../../shared/http/pagination.request.js';
import { NormalizeEmail, Trim } from '../../../../shared/http/transforms.js';
import { MAX_INT4 } from '../../../../shared/kernel/limits.js';
import { USER_SORTS, type UserSort } from '../../application/dto/identity.dto.js';
import { USER_STATUSES, type UserStatus } from '../../domain/user.js';

export class ListUsersRequest extends PaginationRequest {
  /** Part of the name or the email. */
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  role_id?: number;

  @IsOptional()
  @IsIn(USER_STATUSES)
  status?: UserStatus;

  @ApiPropertyOptional()
  @IsIn(USER_SORTS)
  sort: UserSort = '-created_at';
}

class UserProfileRequest {
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  full_name: string;
}

export class CreateUserRequest extends UserProfileRequest {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(MAX_INT4, { each: true })
  role_ids: number[];
}

export class UpdateUserRequest extends IntersectionType(UserProfileRequest, LockVersionRequest) {}

export class AssignRolesRequest extends LockVersionRequest {
  /** All staff roles the person will have. Empty takes every one away. */
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(MAX_INT4, { each: true })
  role_ids: number[];
}

export class LockUserRequest {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  reason: string;
}
