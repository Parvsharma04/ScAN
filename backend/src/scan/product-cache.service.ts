import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { Prisma } from '@prisma/client';

interface CachedProduct {
  barcode: string;
  productName: string;
  brand: string | null;
  category: string | null;
  quantity: string | null;
  imageUrl: string | null;
  rawData: Record<string, unknown> | null;
}

interface ProductCacheInput {
  barcode: string;
  productName: string;
  brand?: string;
  category?: string;
  quantity?: string;
  imageUrl?: string;
  rawData?: Prisma.InputJsonValue;
  source?: string;
}

@Injectable()
export class ProductCacheService {
  constructor(private readonly prisma: PrismaService) { }

  /**
   * Look up a product by barcode in the cache
   * Returns null if not found
   */
  async getByBarcode(barcode: string): Promise<CachedProduct | null> {
    try {
      const cached = await this.prisma.productCache.findUnique({
        where: { barcode },
      });

      if (!cached) {
        console.log(`[ProductCache] Cache MISS for barcode: ${barcode}`);
        return null;
      }

      // Increment hit count
      await this.prisma.productCache.update({
        where: { barcode },
        data: { hitCount: { increment: 1 } },
      });

      console.log(
        `[ProductCache] Cache HIT for barcode: ${barcode} -> ${cached.productName}`,
      );

      return {
        barcode: cached.barcode,
        productName: cached.productName,
        brand: cached.brand,
        category: cached.category,
        quantity: cached.quantity,
        imageUrl: cached.imageUrl,
        rawData: cached.rawData as Record<string, unknown> | null,
      };
    } catch (error) {
      console.error('[ProductCache] Error fetching from cache:', error);
      return null;
    }
  }

  /**
   * Store a product in the cache
   */
  async cacheProduct(input: ProductCacheInput): Promise<void> {
    try {
      await this.prisma.productCache.upsert({
        where: { barcode: input.barcode },
        update: {
          productName: input.productName,
          brand: input.brand ?? null,
          category: input.category ?? null,
          quantity: input.quantity ?? null,
          imageUrl: input.imageUrl ?? null,
          rawData: input.rawData ?? Prisma.JsonNull,
          source: input.source ?? 'openfoodfacts',
          updatedAt: new Date(),
        },
        create: {
          barcode: input.barcode,
          productName: input.productName,
          brand: input.brand ?? null,
          category: input.category ?? null,
          quantity: input.quantity ?? null,
          imageUrl: input.imageUrl ?? null,
          rawData: input.rawData ?? Prisma.JsonNull,
          source: input.source ?? 'openfoodfacts',
          hitCount: 0,
        },
      });

      console.log(
        `[ProductCache] Cached product: ${input.barcode} -> ${input.productName}`,
      );
    } catch (error) {
      console.error('[ProductCache] Error caching product:', error);
      // Don't throw - caching failure shouldn't break the flow
    }
  }

  /**
   * Get cache statistics
   */
  async getStats(): Promise<{
    totalEntries: number;
    topProducts: { barcode: string; productName: string; hitCount: number }[];
  }> {
    try {
      const [totalEntries, topProducts] = await Promise.all([
        this.prisma.productCache.count(),
        this.prisma.productCache.findMany({
          select: { barcode: true, productName: true, hitCount: true },
          orderBy: { hitCount: 'desc' },
          take: 10,
        }),
      ]);

      return { totalEntries, topProducts };
    } catch (error) {
      console.error('[ProductCache] Error getting stats:', error);
      return { totalEntries: 0, topProducts: [] };
    }
  }
}
