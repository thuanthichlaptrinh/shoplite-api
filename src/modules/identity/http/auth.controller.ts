import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import type { Env } from '../../../shared/config/env.js';
import { ApiDataResponse } from '../../../shared/http/api-response.decorator.js';
import { ChangePasswordAction } from '../application/actions/change-password.action.js';
import { LoginAction } from '../application/actions/login.action.js';
import { LogoutAction } from '../application/actions/logout.action.js';
import { RefreshSessionAction } from '../application/actions/refresh-session.action.js';
import { RegisterAction } from '../application/actions/register.action.js';
import type { SignedIn } from '../application/dto/identity.dto.js';
import { GetAccessQuery } from '../application/queries/get-access.query.js';
import { CurrentUser, type AuthenticatedUser } from '../public-api/current-user.decorator.js';
import { Public } from '../public-api/public.decorator.js';
import { AllowTemporaryPassword } from './allow-temporary-password.decorator.js';
import { TrustedOriginGuard } from './guards/trusted-origin.guard.js';
import { ChangePasswordRequest, LoginRequest, RegisterRequest } from './requests/auth.request.js';
import { MeResource, SessionResource } from './resources/auth.resource.js';

const REFRESH_COOKIE = 'refresh_token';
const WEEK = 7 * 24 * 60 * 60 * 1000;

@ApiTags('auth')
@Controller('auth')
@UseGuards(TrustedOriginGuard)
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    private readonly register: RegisterAction,
    private readonly login: LoginAction,
    private readonly refreshSession: RefreshSessionAction,
    private readonly logout: LogoutAction,
    private readonly changePassword: ChangePasswordAction,
    private readonly getAccess: GetAccessQuery,
    config: ConfigService<Env, true>,
  ) {
    this.cookie = {
      httpOnly: true,
      secure: config.get('COOKIE_SECURE', { infer: true }),
      sameSite: 'lax',
      // Sent to these routes only, not with every request.
      path: '/api/v1/auth',
    };
  }

  @Public()
  @Post('register')
  @ApiDataResponse(SessionResource, HttpStatus.CREATED)
  async signUp(
    @Body() request: RegisterRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResource> {
    const signedIn = await this.register.execute({
      email: request.email,
      password: request.password,
      fullName: request.full_name,
    });
    return this.respond(response, signedIn);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiDataResponse(SessionResource)
  async signIn(
    @Body() request: LoginRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResource> {
    return this.respond(response, await this.login.execute(request));
  }

  /** Trades the refresh cookie for a new access token and a new cookie. */
  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiDataResponse(SessionResource)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResource> {
    return this.respond(response, await this.refreshSession.execute(readCookie(request)));
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.logout.execute(readCookie(request));
    response.clearCookie(REFRESH_COOKIE, this.cookie);
  }

  @AllowTemporaryPassword()
  @Get('me')
  @ApiDataResponse(MeResource)
  async me(@CurrentUser() { id }: AuthenticatedUser): Promise<MeResource> {
    const { user, access } = await this.getAccess.execute(id);
    return MeResource.from(user, access);
  }

  /** Signs every other device out. */
  @AllowTemporaryPassword()
  @Post('password/change')
  @HttpCode(HttpStatus.OK)
  @ApiDataResponse(SessionResource)
  async updatePassword(
    @CurrentUser() { id }: AuthenticatedUser,
    @Body() request: ChangePasswordRequest,
    @Res({ passthrough: true }) response: Response,
  ): Promise<SessionResource> {
    const signedIn = await this.changePassword.execute({
      userId: id,
      currentPassword: request.current_password,
      newPassword: request.new_password,
    });
    return this.respond(response, signedIn);
  }

  private respond(response: Response, signedIn: SignedIn): SessionResource {
    response.cookie(REFRESH_COOKIE, signedIn.refreshToken, { ...this.cookie, maxAge: WEEK });
    response.setHeader('Cache-Control', 'no-store');
    return SessionResource.from(signedIn);
  }
}

function readCookie(request: Request): string | undefined {
  const value: unknown = (request.cookies as Record<string, unknown>)[REFRESH_COOKIE];
  return typeof value === 'string' ? value : undefined;
}
