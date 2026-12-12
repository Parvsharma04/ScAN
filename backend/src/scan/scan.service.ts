import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';
import { PrismaService } from '../database/prisma.service';
import { ScanResponse } from './dtos/scan.dto';
import { parsePackageQuantity, suggestIngredientName } from './ingredient-name';
import { ProductCacheService } from './product-cache.service';
import { ProductNameService } from './product-name.service';

interface OpenFoodFactsProduct {
  product_name?: string;
  product_name_en?: string;
  generic_name?: string;
  brands?: string;
  categories?: string;
  quantity?: string;
  image_front_small_url?: string;
  image_url?: string;
}

const NOT_FOUND_MESSAGE =
  "We don't know this barcode yet. Type the name instead.";

@Injectable()
export class ScanService {
  private readonly logger = new Logger('Scan');

  constructor(
    private readonly config: AppConfigService,
    private readonly prisma: PrismaService,
    private readonly cache: ProductCacheService,
    private readonly names: ProductNameService,
  ) {}

  /** Looks up a barcode: our cache first, then Open Food Facts. */
  async scanBarcode(userId: string, barcode: string): Promise<ScanResponse> {
    const cached = await this.cache.get(barcode);
    if (cached) {
      const result = this.buildResponse(
        cached.productName,
        cached.brand,
        cached.imageUrl,
        cached.quantity,
      );
      await this.log(userId, barcode, result);
      return result;
    }

    let product: OpenFoodFactsProduct | undefined;
    try {
      const response = await axios.get<{
        status: number;
        product?: OpenFoodFactsProduct;
      }>(`${this.config.openFoodFactsApiUrl}/product/${barcode}.json`, {
        timeout: 8_000,
        params: {
          fields:
            'product_name,product_name_en,generic_name,brands,categories,quantity,image_front_small_url,image_url',
        },
        // Open Food Facts asks every app to identify itself.
        headers: {
          'User-Agent': 'ScAN/1.0 (https://github.com/Parvsharma04/ScAN)',
        },
        validateStatus: (status) => status < 500,
      });
      product = response.data?.status === 1 ? response.data.product : undefined;
    } catch (error) {
      this.logger.warn(
        `Open Food Facts lookup failed: ${(error as Error).message}`,
      );
      const result: ScanResponse = {
        found: false,
        suggestion: null,
        product: null,
        message:
          "We couldn't reach the product database. Check your connection, or type the name instead.",
      };
      await this.log(userId, barcode, result, 'lookup failed');
      return result;
    }

    const rawName =
      product?.product_name_en ||
      product?.product_name ||
      product?.generic_name;
    if (!product || !rawName?.trim()) {
      const result: ScanResponse = {
        found: false,
        suggestion: null,
        product: null,
        message: NOT_FOUND_MESSAGE,
      };
      await this.log(userId, barcode, result, 'not found');
      return result;
    }

    const brand = product.brands?.split(',')[0]?.trim() || null;
    const productName = await this.names.cleanName(
      rawName,
      brand,
      product.categories,
    );
    const imageUrl = product.image_front_small_url || product.image_url || null;

    await this.cache.save({
      barcode,
      productName,
      brand,
      category: product.categories ?? null,
      quantity: product.quantity ?? null,
      imageUrl,
      rawData: product as Prisma.InputJsonValue,
    });

    const result = this.buildResponse(
      productName,
      brand,
      imageUrl,
      product.quantity,
    );
    await this.log(userId, barcode, result);
    return result;
  }

  private buildResponse(
    productName: string,
    brand: string | null,
    imageUrl: string | null,
    packageQuantity?: string | null,
  ): ScanResponse {
    return {
      found: true,
      suggestion: {
        name: suggestIngredientName(productName),
        ...parsePackageQuantity(packageQuantity),
      },
      product: { name: productName, brand, imageUrl },
    };
  }

  /** Records each scan for debugging. Failures here are ignored. */
  private async log(
    userId: string,
    barcode: string,
    result: ScanResponse,
    error?: string,
  ): Promise<void> {
    try {
      await this.prisma.scanLog.create({
        data: {
          userId,
          scanType: 'barcode',
          rawInput: barcode,
          detectedItem: result.product?.name ?? null,
          normalized: result.suggestion?.name ?? null,
          success: result.found,
          error,
        },
      });
    } catch (e) {
      this.logger.warn(`Scan log failed: ${(e as Error).message}`);
    }
  }
}
