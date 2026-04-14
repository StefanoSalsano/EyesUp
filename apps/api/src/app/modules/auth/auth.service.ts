import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as argon2 from 'argon2';
import * as bcrypt from 'bcryptjs';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '@eyesup/db';
import { randomBytes } from 'node:crypto';
import { MailService } from '../mail/mail.service';
import { LoginResponseDto } from './dto/login.response.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { CheckEmailDto } from './dto/check-email.dto';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class AuthService {
  private readonly accessSecret: string;
  private readonly refreshSecret: string;
  private readonly refreshTtlDays: number;

  constructor(
    private readonly db: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mailService: MailService,
  ) {
    this.accessSecret = this.config.get<string>('JWT_ACCESS_SECRET', 'dev_access_secret_123');
    this.refreshSecret = this.config.get<string>('JWT_REFRESH_SECRET', 'dev_refresh_secret_456');
    this.refreshTtlDays = Number(this.config.get<string>('REFRESH_TTL_DAYS', '30'));
  }

  private async verifyAndMaybeRehash(user: { id: number; passwordHash: string }, plain: string) {
    const hash = user.passwordHash ?? '';
    const isBcrypt = hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$');

    const bcryptHash = hash.startsWith('$2y$') ? hash.replace(/^\$2y\$/, '$2b$') : hash;

    const ok = isBcrypt ? await bcrypt.compare(plain, bcryptHash) : await argon2.verify(hash, plain);

    if (!ok) return false;

    if (isBcrypt) {
      const newHash = await argon2.hash(plain, { type: argon2.argon2id });
      await this.db.prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } });
    }

    return true;
  }

  private addDays(base: Date, days: number) {
    return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
  }

  private async issueTokens(user: { id: number; email: string; role: string }): Promise<LoginResponseDto> {
    const jti = randomUUID();

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, role: user.role },
      { secret: this.accessSecret, expiresIn: '24h' },
    );

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti },
      { secret: this.refreshSecret, expiresIn: `${this.refreshTtlDays}d` },
    );

    await this.db.prisma.refreshToken.create({
      data: {
        id: jti,
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: this.addDays(new Date(), this.refreshTtlDays),
      },
    });

    return { accessToken, refreshToken };
  }

  async getMe(userId: number) {
    const user = await this.db.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        surname: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        build: {
          select: {
            id: true,
            templateVersionId: true,
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Utente non trovato');
    }

    if (user.build && !user.build.templateVersionId) {
      const latestTemplate = await this.db.prisma.templateVersion.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      if (latestTemplate) {
        user.build.templateVersionId = latestTemplate.id;
        // Persist the association to the build
        await this.db.prisma.build.update({
          where: { id: user.build.id },
          data: { templateVersionId: latestTemplate.id },
        });
      }
    }

    return user;
  }

  async checkEmail(userId: number, dto: CheckEmailDto) {
    const existing = await this.db.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing && existing.id !== userId) {
      return { available: false };
    }
    return { available: true };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto) {
    const userToUpdate = await this.db.prisma.user.findUnique({ where: { id: userId } });
    if (!userToUpdate) throw new UnauthorizedException('Utente non trovato');

    const isEmailChange = dto.email !== userToUpdate.email;
    if (isEmailChange) {
      const existing = await this.db.prisma.user.findUnique({ where: { email: dto.email } });
      if (existing && existing.id !== userId) {
        throw new ConflictException('Email già in uso');
      }
    }

    const updated = await this.db.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        surname: dto.surname,
      },

      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        createdAt: true,
        updatedAt: true,
        build: {
          select: {
            id: true,
            templateVersionId: true,
          },
        },
      },
    });

    if (updated.build && !updated.build.templateVersionId) {
      const latestTemplate = await this.db.prisma.templateVersion.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      if (latestTemplate) {
        updated.build.templateVersionId = latestTemplate.id;
        await this.db.prisma.build.update({
          where: { id: updated.build.id },
          data: { templateVersionId: latestTemplate.id },
        });
      }
    }

    if (isEmailChange) {
      await this.initiateEmailChange(userId, dto.email, updated.name);
    }

    return updated;
  }

  private async initiateEmailChange(userId: number, newEmail: string, name: string | null) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = sha256(token);
    const validityMinutes = Number(this.config.get<string>('EMAIL_CHANGE_TTL_MIN', '60'));
    const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);

    // Revoke previous pending changes
    await this.db.prisma.emailChange.updateMany({
      where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
      data: { expiresAt: new Date() },
    });

    await this.db.prisma.emailChange.create({
      data: { userId, newEmail, tokenHash, expiresAt },
    });

    const appUrl = this.config.get<string>('APP_URL', 'http://localhost:5173');
    const confirmUrl = `${appUrl}/confirm-email?token=${token}`;

    await this.mailService.sendEmailChangeConfirmation({
      to: newEmail,
      newEmail,
      confirmUrl,
      appName: this.config.get<string>('APP_NAME', 'EyesUP'),
      validityMinutes,
      userFirstName: name,
      supportEmail: this.config.get<string>('SUPPORT_EMAIL', 'support@eyesup.local'),
    });
  }

  async confirmEmailChange(token: string) {
    const tokenHash = sha256(token);

    const ec = await this.db.prisma.emailChange.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!ec) {
      throw new UnauthorizedException('Token non valido o scaduto');
    }

    // Check if email is already in use by another user now
    const existing = await this.db.prisma.user.findUnique({ where: { email: ec.newEmail } });
    if (existing && existing.id !== ec.userId) {
      throw new ConflictException('Email già in uso da un altro account');
    }

    await this.db.prisma.$transaction([
      this.db.prisma.user.update({
        where: { id: ec.userId },
        data: { email: ec.newEmail, emailVerifiedAt: new Date() },
      }),
      this.db.prisma.emailChange.update({
        where: { id: ec.id },
        data: { usedAt: new Date() },
      }),
      // Revoke all tokens to force re-login with new email
      this.db.prisma.refreshToken.updateMany({
        where: { userId: ec.userId, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { ok: true, email: ec.newEmail };
  }

  async updatePassword(userId: number, dto: UpdatePasswordDto) {
    const user = await this.db.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Utente non trovato');

    const isValid = await this.verifyAndMaybeRehash(
      { id: user.id, passwordHash: user.passwordHash ?? '' },
      dto.currentPassword,
    );

    if (!isValid) {
      throw new ForbiddenException('Password attuale non corretta');
    }

    const newPasswordHash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });

    await this.db.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    // Optionally revoke all active refresh tokens for security
    await this.logoutAll(userId);

    return { ok: true };
  }

  async login(email: string, password: string): Promise<LoginResponseDto> {
    const user = await this.db.prisma.user.findUnique({ where: { email } });
    if (
      !user ||
      !(await this.verifyAndMaybeRehash({ id: user.id, passwordHash: user.passwordHash }, password))
    ) {
      throw new UnauthorizedException('Credenziali non valide');
    }
    return this.issueTokens({ id: user.id, email: user.email, role: user.role });
  }

  async refresh(refreshToken: string) {
    let payload: { sub: number; jti: string; exp: number; iat: number };
    try {
      payload = await this.jwt.verifyAsync(refreshToken, { secret: this.refreshSecret });
    } catch {
      throw new UnauthorizedException('Refresh non valido');
    }

    const row = await this.db.prisma.refreshToken.findUnique({ where: { id: payload.jti } });
    if (!row || row.revokedAt || row.expiresAt < new Date()) {
      throw new ForbiddenException('Refresh revocato/scaduto');
    }
    if (row.tokenHash !== sha256(refreshToken)) {
      throw new ForbiddenException('Mismatch token');
    }

    // rotate
    await this.db.prisma.refreshToken.update({ where: { id: payload.jti }, data: { revokedAt: new Date() } });

    const user = await this.db.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException();

    return this.issueTokens({ id: user.id, email: user.email, role: user.role });
  }

  async logout(refreshToken: string) {
    try {
      const { jti } = await this.jwt.verifyAsync<{ jti: string }>(refreshToken, {
        secret: this.refreshSecret,
      });
      await this.db.prisma.refreshToken
        .update({ where: { id: jti }, data: { revokedAt: new Date() } })
        .catch(() => {
          /* empty */
        });
    } catch {
      // idempotente
    }
    return { ok: true };
  }

  async logoutAll(userId: number) {
    await this.db.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async requestReset(email: string) {
    const user = await this.db.prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundException('Indirizzo email non presente in database');

    const token = randomBytes(32).toString('hex');
    const tokenHash = sha256(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 60 min

    await this.db.prisma.passwordReset.updateMany({
      where: { userId: user.id, usedAt: null, expiresAt: { gt: new Date() } },
      data: { expiresAt: new Date() },
    });

    await this.db.prisma.passwordReset.create({
      data: { userId: user.id, tokenHash, expiresAt },
    });

    const appUrl = process.env.APP_URL ?? 'http://localhost:5173';
    const resetUrl = `${appUrl}/reset?token=${token}`;

    await this.mailService.sendPasswordReset({
      to: user.email,
      resetUrl,
      appName: process.env.APP_NAME ?? 'EyesUP',
      validityMinutes: Number(process.env.RESET_TOKEN_TTL_MIN ?? 60),
      userFirstName: user.name,
      supportEmail: process.env.SUPPORT_EMAIL ?? 'support@eyesup.local',
    });

    // ✅ risposta finale
    if (process.env.NODE_ENV === 'production') {
      return { ok: true };
    }
    return { ok: true, resetUrl }; // utile in dev
  }

  async resetPassword(token: string, newPassword: string) {
    const tokenHash = sha256(token);

    // cerca token valido e non usato
    const pr = await this.db.prisma.passwordReset.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    if (!pr) {
      // privacy-friendly: non rivelare dettagli
      throw new UnauthorizedException('Token non valido o scaduto');
    }

    // aggiorna password (argon2id)
    const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
    await this.db.prisma.$transaction([
      this.db.prisma.user.update({
        where: { id: pr.userId },
        data: { passwordHash },
      }),
      this.db.prisma.passwordReset.update({
        where: { id: pr.id },
        data: { usedAt: new Date() },
      }),
      // logout globale: revoca tutti i refresh attivi
      this.db.prisma.refreshToken.updateMany({
        where: { userId: pr.userId, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { ok: true };
  }
}
