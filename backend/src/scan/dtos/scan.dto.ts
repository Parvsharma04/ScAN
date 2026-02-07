import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class ScanBarcodeDto {
  @IsString()
  barcode: string;

  @IsOptional()
  @IsString()
  manualIngredient?: string; // for manual override/correction
}

export class ScanImageDto {
  @IsString()
  imageBase64: string; // base64 encoded image

  @IsOptional()
  @IsString()
  manualIngredient?: string; // for manual override/correction
}

export class ScanResponseDto {
  success: boolean;
  ingredient: {
    name: string; // normalized ingredient name
    quantity: number;
    unit: string;
    confidence: number; // 0-1 score
  } | null;
  product?: {
    name: string;
    brand?: string;
    category?: string;
    imageUrl?: string;
    quantity?: string;
    source: string;
  };
  raw_detection?: Record<string, any>;
  error?: string;
}

export class AddToPantryDto {
  @IsString()
  ingredientName: string;

  @IsNumber()
  @Min(0.01)
  quantity: number;

  @IsString()
  unit: string; // "pcs", "g", "ml", "tsp", "tbsp"

  @IsOptional()
  @IsString()
  expiryDate?: string; // ISO date format

  @IsString()
  source: string; // "scan" or "manual"

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  confidence?: number;

  @IsOptional()
  @IsString()
  barcode?: string;

  @IsOptional()
  @IsString()
  brand?: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

