import { IsString, IsOptional, IsBoolean, IsNumber } from 'class-validator';

export class AddShoppingItemDto {
    @IsString()
    name: string;

    @IsString()
    @IsOptional()
    quantity?: string;

    @IsString()
    @IsOptional()
    unit?: string;

    @IsString()
    @IsOptional()
    category?: string;
}

export class UpdateShoppingItemDto {
    @IsString()
    @IsOptional()
    name?: string;

    @IsString()
    @IsOptional()
    quantity?: string;

    @IsString()
    @IsOptional()
    unit?: string;

    @IsBoolean()
    @IsOptional()
    checked?: boolean;

    @IsString()
    @IsOptional()
    category?: string;
}
