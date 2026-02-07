import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { BarcodeService } from './barcode.service';
import { AddToPantryDto, ScanBarcodeDto, ScanImageDto } from './dtos/scan.dto';
import { ImageService } from './image.service';
import { IngredientNormalizerService } from './ingredient-normalizer.service';

@Injectable()
export class ScanService {
  constructor(
    private barcodeService: BarcodeService,
    private imageService: ImageService,
    private normalizer: IngredientNormalizerService,
    private prisma: PrismaService,
  ) { }

  /**
   * Process barcode scan
   */
  async scanBarcode(userId: string, dto: ScanBarcodeDto): Promise<{
    success: boolean;
    ingredient: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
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
  }> {
    // If manual ingredient provided, use that instead
    if (dto.manualIngredient) {
      const normalized = this.normalizer.parseProductString(
        dto.manualIngredient,
      );

      if (!this.normalizer.isValidIngredient(normalized.name)) {
        throw new BadRequestException('Invalid ingredient name');
      }

      await this.logScan(userId, 'barcode', dto.barcode, normalized.name, 1);

      return {
        success: true,
        ingredient: {
          name: normalized.name,
          quantity: normalized.quantity,
          unit: normalized.unit,
          confidence: 1.0,
        },
      };
    }

    // Otherwise, use barcode service
    const result = await this.barcodeService.scanBarcode(dto.barcode);

    if (result.success && result.ingredient) {
      await this.logScan(
        userId,
        'barcode',
        dto.barcode,
        result.ingredient.name,
        result.ingredient.confidence,
      );

      return {
        success: true,
        ingredient: result.ingredient,
        product: result.product,
        raw_detection: result.raw_detection,
      };
    } else {
      await this.logScan(userId, 'barcode', dto.barcode, null, 0, result.error);
      return {
        success: false,
        ingredient: null,
        error: result.error,
      };
    }
  }

  /**
   * Process image scan
   */
  async scanImage(userId: string, dto: ScanImageDto): Promise<{
    success: boolean;
    ingredient: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    } | null;
    raw_detection?: Record<string, any>;
    error?: string;
  }> {
    // If manual ingredient provided, use that instead
    if (dto.manualIngredient) {
      const normalized = this.normalizer.parseProductString(
        dto.manualIngredient,
      );

      if (!this.normalizer.isValidIngredient(normalized.name)) {
        throw new BadRequestException('Invalid ingredient name');
      }

      await this.logScan(userId, 'image', 'manual-override', normalized.name, 1);

      return {
        success: true,
        ingredient: {
          name: normalized.name,
          quantity: normalized.quantity,
          unit: normalized.unit,
          confidence: 1.0,
        },
      };
    }

    // Otherwise, use image service
    const result = await this.imageService.scanImage(dto.imageBase64);

    if (result.success && result.ingredient) {
      await this.logScan(
        userId,
        'image',
        dto.imageBase64.substring(0, 50),
        result.ingredient.name,
        result.ingredient.confidence,
      );

      return {
        success: true,
        ingredient: result.ingredient,
        raw_detection: result.raw_detection,
      };
    } else {
      await this.logScan(
        userId,
        'image',
        dto.imageBase64.substring(0, 50),
        null,
        0,
        result.error,
      );
      return {
        success: false,
        ingredient: null,
        error: result.error,
      };
    }
  }

  /**
   * Add scanned item to user's pantry
   */
  async addToPantry(userId: string, dto: AddToPantryDto) {
    // Validate ingredient
    if (!this.normalizer.isValidIngredient(dto.ingredientName)) {
      throw new BadRequestException('Invalid ingredient name');
    }

    // Validate quantity
    if (dto.quantity <= 0) {
      throw new BadRequestException('Quantity must be positive');
    }

    // Normalize ingredient name
    const normalizedName = this.normalizer.normalizeIngredientName(
      dto.ingredientName,
    );
    const normalizedUnit = this.normalizer.normalizeUnit(dto.unit);

    // Check if ingredient already exists in pantry
    const existing = await this.prisma.pantryItem.findUnique({
      where: {
        userId_ingredientName: {
          userId,
          ingredientName: normalizedName,
        },
      },
    });

    let pantryItem;

    if (existing) {
      // Update existing item: add quantity
      pantryItem = await this.prisma.pantryItem.update({
        where: { id: existing.id },
        data: {
          quantity: existing.quantity + dto.quantity,
          updatedAt: new Date(),
          // Update expiry only if provided and newer
          ...(dto.expiryDate && {
            expiryDate: new Date(dto.expiryDate),
          }),
          // Update product metadata if provided
          ...(dto.barcode && { barcode: dto.barcode }),
          ...(dto.brand && { brand: dto.brand }),
          ...(dto.imageUrl && { imageUrl: dto.imageUrl }),
        },
      });
    } else {
      // Create new pantry item
      pantryItem = await this.prisma.pantryItem.create({
        data: {
          userId,
          ingredientName: normalizedName,
          quantity: dto.quantity,
          unit: normalizedUnit,
          expiryDate: dto.expiryDate ? new Date(dto.expiryDate) : null,
          source: dto.source,
          confidence: dto.confidence || 0.8,
          barcode: dto.barcode,
          brand: dto.brand,
          imageUrl: dto.imageUrl,
        },
      });
    }

    // Create pantry log entry
    await this.prisma.pantryLog.create({
      data: {
        userId,
        pantryItemId: pantryItem.id,
        action: 'add',
        quantityChange: dto.quantity,
        reason: `Added via ${dto.source}`,
      },
    });

    return {
      success: true,
      pantryItem: {
        id: pantryItem.id,
        ingredientName: pantryItem.ingredientName,
        quantity: pantryItem.quantity,
        unit: pantryItem.unit,
        expiryDate: pantryItem.expiryDate,
        source: pantryItem.source,
        barcode: pantryItem.barcode,
        brand: pantryItem.brand,
        imageUrl: pantryItem.imageUrl,
      },
    };
  }

  /**
   * Get user's pantry items
   */
  async getPantry(userId: string) {
    const items = await this.prisma.pantryItem.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        ingredientName: true,
        quantity: true,
        unit: true,
        expiryDate: true,
        source: true,
        barcode: true,
        brand: true,
        imageUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return items;
  }

  /**
   * Update pantry item quantity (consume, adjust)
   */
  async updatePantryItem(
    userId: string,
    itemId: string,
    quantityChange: number,
    action: 'consume' | 'adjust' | 'expire',
  ) {
    const item = await this.prisma.pantryItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.userId !== userId) {
      throw new BadRequestException('Item not found or unauthorized');
    }

    const newQuantity = item.quantity + quantityChange;

    if (newQuantity < 0) {
      throw new BadRequestException(
        'Quantity cannot be negative. Please remove the item instead.',
      );
    }

    // Update item
    const updated = await this.prisma.pantryItem.update({
      where: { id: itemId },
      data: {
        quantity: newQuantity,
        updatedAt: new Date(),
      },
    });

    // Log the action
    await this.prisma.pantryLog.create({
      data: {
        userId,
        pantryItemId: itemId,
        action,
        quantityChange,
      },
    });

    return {
      success: true,
      item: updated,
    };
  }

  /**
   * Remove item from pantry
   */
  async removePantryItem(userId: string, itemId: string) {
    const item = await this.prisma.pantryItem.findUnique({
      where: { id: itemId },
    });

    if (!item || item.userId !== userId) {
      throw new BadRequestException('Item not found or unauthorized');
    }

    await this.prisma.pantryItem.delete({
      where: { id: itemId },
    });

    // Log removal
    await this.prisma.pantryLog.create({
      data: {
        userId,
        pantryItemId: itemId,
        action: 'expire', // treat deletion as expiry
        quantityChange: -item.quantity,
      },
    });

    return { success: true };
  }

  /**
   * Log scan attempt (for analytics and debugging)
   */
  private async logScan(
    userId: string,
    scanType: string,
    rawInput: string,
    detectedItem: string | null,
    confidence: number,
    error?: string,
  ) {
    try {
      await this.prisma.scanLog.create({
        data: {
          userId,
          scanType,
          rawInput: rawInput.substring(0, 500), // Truncate for storage
          detectedItem,
          confidence,
          success: !!detectedItem,
          error,
        },
      });
    } catch (err) {
      console.error('Failed to log scan:', err);
      // Non-critical, don't throw
    }
  }
}
