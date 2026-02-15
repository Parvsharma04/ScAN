import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';
import { LoginDto, RegisterDto, UpdatePreferencesDto } from './dtos/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) { }

  async register(dto: RegisterDto) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        password: hashedPassword,
        name: dto.name || null,
      },
    });

    // Generate JWT
    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.password);

    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        diet: true,
        allergies: true,
        cuisinePreference: true,
        ethnicity: true,
        cookingSkill: true,
        householdSize: true,
        healthGoals: true,
        budgetPreference: true,
        maxCookTime: true,
        onboardingComplete: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const updateData: Record<string, any> = {};

    if (dto.diet !== undefined) updateData.diet = dto.diet;
    if (dto.allergies !== undefined) updateData.allergies = dto.allergies;
    if (dto.cuisinePreference !== undefined) updateData.cuisinePreference = dto.cuisinePreference;
    if (dto.ethnicity !== undefined) updateData.ethnicity = dto.ethnicity;
    if (dto.cookingSkill !== undefined) updateData.cookingSkill = dto.cookingSkill;
    if (dto.householdSize !== undefined) updateData.householdSize = dto.householdSize;
    if (dto.healthGoals !== undefined) updateData.healthGoals = dto.healthGoals;
    if (dto.budgetPreference !== undefined) updateData.budgetPreference = dto.budgetPreference;
    if (dto.maxCookTime !== undefined) updateData.maxCookTime = dto.maxCookTime;
    if (dto.onboardingComplete !== undefined) updateData.onboardingComplete = dto.onboardingComplete;

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        diet: true,
        allergies: true,
        cuisinePreference: true,
        ethnicity: true,
        cookingSkill: true,
        householdSize: true,
        healthGoals: true,
        budgetPreference: true,
        maxCookTime: true,
        onboardingComplete: true,
      },
    });

    return updatedUser;
  }
}

