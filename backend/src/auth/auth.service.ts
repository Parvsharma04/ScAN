import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import {
  AuthResponse,
  LoginDto,
  PublicUser,
  RegisterDto,
  UpdatePreferencesDto,
} from './dtos/auth.dto';

const GUEST_EMAIL_DOMAIN = '@guest.scan.local';

/** Turns a JSON column into a string array, ignoring anything unexpected. */
function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === 'string')
    : [];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  /** Strips private fields (password, internal guest email) before sending a user to the app. */
  toPublicUser(user: User): PublicUser {
    return {
      id: user.id,
      email: user.isGuest ? null : user.email,
      name: user.name,
      isGuest: user.isGuest,
      diet: user.diet,
      allergies: toStringArray(user.allergies),
      cuisinePreference: toStringArray(user.cuisinePreference),
      householdSize: user.householdSize,
      onboardingComplete: user.onboardingComplete,
    };
  }

  private respond(user: User): AuthResponse {
    return {
      token: this.jwt.sign({ sub: user.id }),
      user: this.toPublicUser(user),
    };
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = this.normalizeEmail(dto.email);
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException(
        'An account with this email already exists. Try signing in.',
      );
    }
    const user = await this.prisma.user.create({
      data: {
        email,
        password: await bcrypt.hash(dto.password, 10),
        name: dto.name?.trim() || null,
      },
    });
    return this.respond(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.prisma.user.findUnique({
      where: { email: this.normalizeEmail(dto.email) },
    });
    if (
      !user?.password ||
      !(await bcrypt.compare(dto.password, user.password))
    ) {
      throw new UnauthorizedException('Email or password is wrong.');
    }
    return this.respond(user);
  }

  /** Creates an anonymous account so people can try the app before signing up. */
  async createGuest(): Promise<AuthResponse> {
    const user = await this.prisma.user.create({
      data: { email: `${randomUUID()}${GUEST_EMAIL_DOMAIN}`, isGuest: true },
    });
    return this.respond(user);
  }

  /** Turns a guest account into a real one, keeping the pantry, favorites and list. */
  async upgradeGuest(userId: string, dto: RegisterDto): Promise<AuthResponse> {
    const user = await this.findUser(userId);
    if (!user.isGuest) {
      throw new ConflictException('This account already has an email.');
    }
    const email = this.normalizeEmail(dto.email);
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException(
        'An account with this email already exists. Try signing in.',
      );
    }
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        email,
        password: await bcrypt.hash(dto.password, 10),
        name: dto.name?.trim() || user.name,
        isGuest: false,
      },
    });
    return this.respond(updated);
  }

  async getMe(userId: string): Promise<PublicUser> {
    return this.toPublicUser(await this.findUser(userId));
  }

  async updatePreferences(
    userId: string,
    dto: UpdatePreferencesDto,
  ): Promise<PublicUser> {
    await this.findUser(userId);
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name,
        diet: dto.diet,
        allergies: dto.allergies,
        cuisinePreference: dto.cuisinePreference,
        householdSize: dto.householdSize,
        onboardingComplete: dto.onboardingComplete,
      },
    });
    return this.toPublicUser(updated);
  }

  /** Deletes the account and everything that belongs to it. */
  async deleteAccount(userId: string): Promise<{ deleted: true }> {
    await this.findUser(userId);
    // These tables store userId without a foreign key, so clean them up by hand.
    await this.prisma.$transaction([
      this.prisma.scanLog.deleteMany({ where: { userId } }),
      this.prisma.recipeRequest.deleteMany({ where: { userId } }),
      this.prisma.user.delete({ where: { id: userId } }),
    ]);
    return { deleted: true };
  }

  private async findUser(userId: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }
}
