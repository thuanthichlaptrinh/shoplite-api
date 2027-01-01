import { IntersectionType } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { LockVersionRequest } from '../../../../shared/http/lock-version.request.js';
import { Trim } from '../../../../shared/http/transforms.js';
import { PERMISSIONS, type Permission } from '../../domain/permission.js';
import { ROLE_CODE_PATTERN } from '../../domain/role.js';

class RoleDetailsRequest {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Trim()
  @IsString()
  @MaxLength(300)
  description: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn(PERMISSIONS, { each: true })
  permissions: Permission[];
}

export class CreateRoleRequest extends RoleDetailsRequest {
  /**
   * Cannot be changed later.
   * @example 'CUSTOMER_SUPPORT'
   */
  @IsString()
  @Matches(ROLE_CODE_PATTERN)
  code: string;
}

export class UpdateRoleRequest extends IntersectionType(RoleDetailsRequest, LockVersionRequest) {}
