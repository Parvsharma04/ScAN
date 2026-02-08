import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { ProductCacheService } from './product-cache.service';
import { ProductNameService } from './product-name.service';

// OpenFoodFacts API response types
interface OpenFoodFactsProduct {
  code?: string;
  product_name?: string;
  generic_name?: string;
  categories?: string;
  brands?: string;
  quantity?: string;
  image_url?: string;
  image_front_url?: string;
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
  image_url?: string;
  image_front_url?: string;
}

@Injectable()
export class BarcodeService {
  private readonly OPENFOODFACTS_API = 'https://world.openfoodfacts.org/api/v0';

  constructor(
    private productNameService: ProductNameService,
    private productCacheService: ProductCacheService,
    private prisma: PrismaService,
  ) { }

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
    product?: {
      name: string;
      brand?: string;
      category?: string;
      imageUrl?: string;
      quantity?: string;
      source: string;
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

      // 1. Check cache first - avoid API/LLM calls if we have this product
      const cachedProduct =
        await this.productCacheService.getByBarcode(barcode);
      if (cachedProduct) {
        // Parse quantity from cached data
        let quantityFromCache = 1;
        let unitFromCache = 'pcs';
        if (cachedProduct.quantity) {
          const qtyMatch = cachedProduct.quantity.match(
            /(\d+(?:\.\d+)?)\s*(g|kg|ml|l|oz|lb)?/i,
          );
          if (qtyMatch) {
            quantityFromCache = parseFloat(qtyMatch[1]);
            if (qtyMatch[2]) {
              unitFromCache = qtyMatch[2].toLowerCase();
            }
          }
        }

        return {
          success: true,
          ingredient: {
            name: cachedProduct.productName,
            quantity: quantityFromCache,
            unit: unitFromCache,
            confidence: 0.95, // Higher confidence for cached results
          },
          product: {
            name: cachedProduct.productName,
            brand: cachedProduct.brand || undefined,
            category: cachedProduct.category || undefined,
            imageUrl: cachedProduct.imageUrl || undefined,
            quantity: cachedProduct.quantity || undefined,
            source: 'cache',
          },
          raw_detection: {
            code: barcode,
            product_name: cachedProduct.productName,
            categories: cachedProduct.category,
            brands: cachedProduct.brand,
            quantity: cachedProduct.quantity,
            source: 'cache',
          },
        };
      }

      // 2. Query OpenFoodFacts API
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

      // Use LLM to extract a clean, complete product name
      // This handles cases like "PINTOLA" -> "Pintola Peanut Butter"
      const cleanedProductName =
        await this.productNameService.extractProductName(
          productName,
          productData.brands,
          productData.categories,
          productData.quantity,
        );

      // Validate the product name
      if (!cleanedProductName || cleanedProductName.length < 2) {
        return {
          success: false,
          error: 'Unable to extract valid product name',
        };
      }

      // 3. Cache the result for future lookups (store entire API response)
      await this.productCacheService.cacheProduct({
        barcode,
        productName: cleanedProductName,
        brand: productData.brands,
        category: productData.categories,
        quantity: productData.quantity,
        imageUrl: productData.image_url || productData.image_front_url,
        rawData: apiResponse as unknown as Prisma.InputJsonValue, // Store entire API response
        source: 'openfoodfacts',
      });

      return {
        success: true,
        ingredient: {
          name: cleanedProductName,
          quantity: quantityFromProduct,
          unit: unitFromProduct,
          confidence: 0.9, // High confidence for barcode matches
        },
        product: {
          name: cleanedProductName,
          brand: productData.brands || undefined,
          category: productData.categories || undefined,
          imageUrl: productData.image_url || productData.image_front_url || undefined,
          quantity: productData.quantity || undefined,
          source: 'openfoodfacts',
        },
        raw_detection: {
          code: productData.code,
          product_name: productData.product_name,
          categories: productData.categories,
          brands: productData.brands,
          quantity: productData.quantity,
          image_url: productData.image_url,
          source: 'openfoodfacts',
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
    // Try to get from cache
    const cachedProduct = await this.productCacheService.getByBarcode(barcode);
    if (cachedProduct) {
      let quantityFromCache = 1;
      let unitFromCache = 'pcs';
      if (cachedProduct.quantity) {
        const qtyMatch = cachedProduct.quantity.match(
          /(\d+(?:\.\d+)?)\s*(g|kg|ml|l|oz|lb)?/i,
        );
        if (qtyMatch) {
          quantityFromCache = parseFloat(qtyMatch[1]);
          if (qtyMatch[2]) {
            unitFromCache = qtyMatch[2].toLowerCase();
          }
        }
      }

      return {
        success: true,
        ingredient: {
          name: cachedProduct.productName,
          quantity: quantityFromCache,
          unit: unitFromCache,
          confidence: 0.9,
        },
      };
    }

    return {
      success: false,
      error: 'Product not found in cache',
    };
  }
}
