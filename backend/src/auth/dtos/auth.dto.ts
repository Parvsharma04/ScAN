import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsString()
  @IsOptional()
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
  diet?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allergies?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cuisinePreference?: string[];

  @IsOptional()
  @IsString()
  ethnicity?: string;

  @IsOptional()
  @IsString()
  cookingSkill?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  householdSize?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  healthGoals?: string[];

  @IsOptional()
  @IsString()
  budgetPreference?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxCookTime?: number;

  @IsOptional()
  @IsBoolean()
  onboardingComplete?: boolean;
}

export class AuthResponseDto {
  token: string;
  user: {
    id: string;
    email: string;
    name: string | null;
  };
}
