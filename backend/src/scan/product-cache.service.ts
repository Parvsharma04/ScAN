import { Injectable, Logger } from '@nestjs/common';
import { Prisma, ProductCache } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export interface ProductCacheInput {
  barcode: string;
  productName: string;
  brand?: string | null;
  category?: string | null;
  quantity?: string | null;
  imageUrl?: string | null;
  rawData?: Prisma.InputJsonValue;
}

/** Remembers barcode lookups so repeat scans are instant and don't hit external APIs. */
@Injectable()
export class ProductCacheService {
  private readonly logger = new Logger('ProductCache');

  constructor(private readonly prisma: PrismaService) {}

  async get(barcode: string): Promise<ProductCache | null> {
    try {
      const cached = await this.prisma.productCache.findUnique({
        where: { barcode },
      });
      if (cached) {
        await this.prisma.productCache.update({
          where: { barcode },
          data: { hitCount: { increment: 1 } },
        });
      }
      return cached;
    } catch (error) {
      this.logger.error(`Cache read failed: ${(error as Error).message}`);
      return null;
    }
  }

  async save(input: ProductCacheInput): Promise<void> {
    const data = {
      productName: input.productName,
      brand: input.brand ?? null,
      category: input.category ?? null,
      quantity: input.quantity ?? null,
      imageUrl: input.imageUrl ?? null,
      rawData: input.rawData ?? Prisma.JsonNull,
      source: 'openfoodfacts',
    };
    try {
      await this.prisma.productCache.upsert({
        where: { barcode: input.barcode },
        update: data,
        create: { barcode: input.barcode, ...data },
      });
    } catch (error) {
      // Caching is an optimisation; a failure here must not break scanning.
      this.logger.error(`Cache write failed: ${(error as Error).message}`);
    }
  }
}
