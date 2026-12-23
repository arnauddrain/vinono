import { setTimeout as sleep } from 'node:timers/promises';
import { Body, Controller, HttpCode, Post, Res, UnauthorizedException } from '@nestjs/common';
import { loginInputSchema, type LoginInput } from '@vinono/shared';
import type { Response } from 'express';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { loadConfig } from '../config.js';
import { createSessionToken, safeEqual, SESSION_COOKIE, SESSION_DURATION_MS } from './session.js';

@Controller('auth')
export class AuthController {
  private readonly config = loadConfig();

  @Post('login')
  @HttpCode(204)
  async login(
    @Body(new ZodValidationPipe(loginInputSchema)) input: LoginInput,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const { credentials, production } = this.config;

    // Evaluate both comparisons so timing does not reveal which one failed.
    const userOk = safeEqual(input.user.trim(), credentials.user);
    const passwordOk = safeEqual(input.password, credentials.password);
    if (!userOk || !passwordOk) {
      await sleep(1000); // Slows down password guessing.
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }

    res.cookie(SESSION_COOKIE, createSessionToken(credentials), {
      httpOnly: true,
      secure: production,
      sameSite: 'lax',
      maxAge: SESSION_DURATION_MS,
      path: '/',
    });
  }

  @Post('logout')
  @HttpCode(204)
  logout(@Res({ passthrough: true }) res: Response): void {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
  }
}
