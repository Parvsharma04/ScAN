import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ALLERGENS, CUISINES, DIETS } from '../../common/preferences';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}

export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  password: string;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsIn(DIETS)
  diet?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(ALLERGENS, { each: true })
  allergies?: string[];

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(CUISINES, { each: true })
  cuisinePreference?: string[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  householdSize?: number;

  @IsOptional()
  @IsBoolean()
  onboardingComplete?: boolean;
}

/** What the app sees about the signed-in user. */
export interface PublicUser {
  id: string;
  email: string | null;
  name: string | null;
  isGuest: boolean;
  diet: string | null;
  allergies: string[];
  cuisinePreference: string[];
  householdSize: number;
  onboardingComplete: boolean;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}
