import type { SignedIn } from '../../application/dto/identity.dto.js';
import type { Access } from '../../domain/access.js';
import type { User } from '../../domain/user.js';

export class SignedInUserResource {
  id: number;
  email: string;
  full_name: string;
  /** Codes of the roles. */
  roles: string[];
  /** Everything else answers 403 PASSWORD_CHANGE_REQUIRED until the password is changed. */
  must_change_password: boolean;

  static from(this: void, user: User): SignedInUserResource {
    return {
      id: user.id,
      email: user.email,
      full_name: user.fullName,
      roles: user.roles.map((role) => role.code),
      must_change_password: user.mustChangePassword,
    };
  }
}

/** The refresh token is not in here: it travels in an httpOnly cookie only. */
export class SessionResource {
  access_token: string;
  /** Seconds. */
  expires_in: number;
  user: SignedInUserResource;

  static from(this: void, { accessToken, expiresIn, user }: SignedIn): SessionResource {
    return {
      access_token: accessToken,
      expires_in: expiresIn,
      user: SignedInUserResource.from(user),
    };
  }
}

export class MeResource extends SignedInUserResource {
  /** For showing and hiding things. The server checks again on every request. */
  permissions: string[];

  static override from(this: void, user: User, access?: Access): MeResource {
    return Object.assign(SignedInUserResource.from(user), {
      permissions: access?.permissions ?? [],
    });
  }
}
