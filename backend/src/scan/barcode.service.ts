import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../database/prisma.service';
import { IngredientNormalizerService } from './ingredient-normalizer.service';

@Injectable()
export class BarcodeService {
  private readonly OPENFOODFACTS_API = 'https://world.openfoodfacts.org/api/v0';

  constructor(
    private normalizer: IngredientNormalizerService,
    private prisma: PrismaService,
  ) {}

  /**
   * Scan a barcode and retrieve product information from OpenFoodFacts
   */
  async scanBarcode(barcode: string): Promise<{
    success: boolean;
    ingredient?: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    };
    raw_detection?: Record<string, any>;
    error?: string;
  }> {
    try {
      // Validate barcode format (basic check)
      if (!barcode || barcode.length < 8 || barcode.length > 14) {
        return {
          success: false,
          error: 'Invalid barcode format',
        };
      }

      // Query OpenFoodFacts API
      const response = await axios.get(
        `${this.OPENFOODFACTS_API}/product/${barcode}.json`,
        {
          timeout: 5000,
        },
      );

      const product = response.data;

      // Check if product was found
      if (!product || response.data.status === 0) {
        return {
          success: false,
          error: 'Product not found in database',
        };
      }

      // Extract product name
      const productName =
        product.product_name || product.generic_name || barcode;

      if (!productName) {
        return {
          success: false,
          error: 'Unable to identify product',
        };
      }

      // Parse the product string to extract ingredient details
      const normalized = this.normalizer.parseProductString(productName);

      // Validate the normalized ingredient
      if (!this.normalizer.isValidIngredient(normalized.name)) {
        return {
          success: false,
          error: 'Unable to extract valid ingredient name',
        };
      }

      return {
        success: true,
        ingredient: {
          name: normalized.name,
          quantity: normalized.quantity,
          unit: normalized.unit,
          confidence: 0.9, // High confidence for barcode matches
        },
        raw_detection: {
          code: product.code,
          product_name: product.product_name,
          categories: product.categories,
          brands: product.brands,
          quantity: product.quantity,
        },
      };
    } catch (error) {
      console.error('Barcode scan error:', error);

      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          return {
            success: false,
            error: 'Product not found',
          };
        }
        if (error.code === 'ECONNABORTED') {
          return {
            success: false,
            error: 'Request timeout',
          };
        }
      }

      return {
        success: false,
        error: 'Failed to scan barcode',
      };
    }
  }

  /**
   * Fallback: Try to identify product from barcode using local cache
   * (useful when API is down)
   */
  async scanBarcodeOffline(barcode: string): Promise<{
    success: boolean;
    ingredient?: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    };
    error?: string;
  }> {
    try {
      // Check if we have this barcode cached in logs (optional optimization)
      // For MVP, just return an error
      return {
        success: false,
        error: 'Offline mode not yet implemented',
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to scan barcode offline',
      };
    }
  }
}
