import {
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { UNITS } from '../../common/preferences';

export class AddPantryItemDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name: string;

  @IsNumber()
  @Min(0.01)
  @Max(100000)
  quantity: number;

  @IsIn(UNITS)
  unit: string;

  /** ISO date (YYYY-MM-DD or full timestamp). Omit or send null when unknown. */
  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsDateString()
  expiryDate?: string | null;

  @IsOptional()
  @IsIn(['scan', 'manual', 'shopping'])
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  barcode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;
}

export class UpdatePantryItemDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.01)
  @Max(100000)
  quantity?: number;

  @IsOptional()
  @IsIn(UNITS)
  unit?: string;

  @IsOptional()
  @ValidateIf((_, value) => value !== null)
  @IsDateString()
  expiryDate?: string | null;
}

export interface PantryItemResponse {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  expiryDate: string | null;
  source: string;
  barcode: string | null;
  brand: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}
