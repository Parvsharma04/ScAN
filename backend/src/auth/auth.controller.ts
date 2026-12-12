import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { User } from './decorators/user.decorator';
import {
  AuthResponse,
  LoginDto,
  PublicUser,
  RegisterDto,
  UpdatePreferencesDto,
} from './dtos/auth.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto): Promise<AuthResponse> {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto): Promise<AuthResponse> {
    return this.auth.login(dto);
  }

  @Post('guest')
  guest(): Promise<AuthResponse> {
    return this.auth.createGuest();
  }

  @Post('upgrade')
  @UseGuards(JwtAuthGuard)
  upgrade(
    @User('id') userId: string,
    @Body() dto: RegisterDto,
  ): Promise<AuthResponse> {
    return this.auth.upgradeGuest(userId, dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@User('id') userId: string): Promise<PublicUser> {
    return this.auth.getMe(userId);
  }

  @Patch('preferences')
  @UseGuards(JwtAuthGuard)
  updatePreferences(
    @User('id') userId: string,
    @Body() dto: UpdatePreferencesDto,
  ): Promise<PublicUser> {
    return this.auth.updatePreferences(userId, dto);
  }

  @Delete('me')
  @UseGuards(JwtAuthGuard)
  deleteAccount(@User('id') userId: string): Promise<{ deleted: true }> {
    return this.auth.deleteAccount(userId);
  }
}
