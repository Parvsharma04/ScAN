import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AddShoppingItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name: string;

  /** Free text like "2", "500 g" or "1 dozen". */
  @IsOptional()
  @IsString()
  @MaxLength(30)
  quantity?: string;
}

export class AddShoppingItemsDto {
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  names: string[];
}

export class UpdateShoppingItemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  quantity?: string;

  @IsOptional()
  @IsBoolean()
  checked?: boolean;
}

export interface ShoppingItemResponse {
  id: string;
  name: string;
  quantity: string | null;
  checked: boolean;
  createdAt: Date;
}

export interface ShoppingListResponse {
  items: ShoppingItemResponse[];
}
