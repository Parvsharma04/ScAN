import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { PrismaService } from '../database/prisma.service';
import { IngredientNormalizerService } from './ingredient-normalizer.service';

// OpenFoodFacts API response types
interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  generic_name?: string;
  categories?: string;
  brands?: string;
  quantity?: string;
  product?: OpenFoodFactsProduct;
}

interface OpenFoodFactsResponse {
  status: number;
  product?: OpenFoodFactsProduct;
  code?: string;
  product_name?: string;
  generic_name?: string;
  categories?: string;
  brands?: string;
  quantity?: string;
}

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
    raw_detection?: Record<string, unknown>;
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
      const response = await axios.get<OpenFoodFactsResponse>(
        `${this.OPENFOODFACTS_API}/product/${barcode}.json`,
        {
          timeout: 5000,
        },
      );

      const apiResponse = response.data;

      // Check if product was found
      if (!apiResponse || apiResponse.status === 0) {
        return {
          success: false,
          error: 'Product not found in database',
        };
      }

      // Extract the best product name from available fields
      // Priority: generic_name > product_name > categories
      const productData = apiResponse.product || apiResponse;
      let productName = '';

      // Try generic_name first (usually cleaner)
      if (productData.generic_name && productData.generic_name.trim()) {
        productName = productData.generic_name;
      }
      // Then product_name
      else if (productData.product_name && productData.product_name.trim()) {
        productName = productData.product_name;
      }
      // Try categories as fallback
      else if (productData.categories && productData.categories.trim()) {
        // Get the most specific category (last one)
        const categories = productData.categories.split(',');
        productName = categories[categories.length - 1].trim();
      }

      // If still no name, use barcode as fallback
      if (!productName) {
        productName = barcode;
      }

      // Also extract quantity from the product data if available
      let quantityFromProduct = 1;
      let unitFromProduct = 'pcs';

      if (productData.quantity) {
        const qtyMatch = productData.quantity.match(
          /(\d+(?:\.\d+)?)\s*(g|kg|ml|l|oz|lb)?/i,
        );
        if (qtyMatch) {
          quantityFromProduct = parseFloat(qtyMatch[1]);
          if (qtyMatch[2]) {
            unitFromProduct = qtyMatch[2].toLowerCase();
          }
        }
      }

      // For barcode scans, use the full product name directly
      // Don't normalize to generic ingredients - we want "Pintola Peanut Butter" not just "butter"
      // Just clean up the name by removing excessive whitespace and trimming
      const cleanedProductName = productName.replace(/\s+/g, ' ').trim();

      // Validate the product name
      if (!cleanedProductName || cleanedProductName.length < 2) {
        return {
          success: false,
          error: 'Unable to extract valid product name',
        };
      }

      return {
        success: true,
        ingredient: {
          name: cleanedProductName,
          quantity: quantityFromProduct,
          unit: unitFromProduct,
          confidence: 0.9, // High confidence for barcode matches
        },
        raw_detection: {
          code: productData.code,
          product_name: productData.product_name,
          categories: productData.categories,
          brands: productData.brands,
          quantity: productData.quantity,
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
  scanBarcodeOffline(_barcode: string): {
    success: boolean;
    ingredient?: {
      name: string;
      quantity: number;
      unit: string;
      confidence: number;
    };
    error?: string;
  } {
    // Check if we have this barcode cached in logs (optional optimization)
    // For MVP, just return an error
    return {
      success: false,
      error: 'Offline mode not yet implemented',
    };
  }
}
