import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PantryItem } from '@prisma/client';
import { tidyName } from '../common/ingredients';
import { PrismaService } from '../database/prisma.service';
import {
  AddPantryItemDto,
  PantryItemResponse,
  UpdatePantryItemDto,
} from './dtos/pantry.dto';

/** Picks the earlier of two expiry dates, since the older food should be used first. */
function earliest(a: Date | null, b: Date | null): Date | null {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

@Injectable()
export class PantryService {
  constructor(private readonly prisma: PrismaService) {}

  toResponse(item: PantryItem): PantryItemResponse {
    return {
      id: item.id,
      name: item.ingredientName,
      quantity: item.quantity,
      unit: item.unit,
      expiryDate: item.expiryDate?.toISOString() ?? null,
      source: item.source,
      barcode: item.barcode,
      brand: item.brand,
      imageUrl: item.imageUrl,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    };
  }

  /** All items, soonest expiry first; items without a date go last. */
  async list(userId: string): Promise<PantryItemResponse[]> {
    const items = await this.prisma.pantryItem.findMany({
      where: { userId },
      orderBy: [
        { expiryDate: { sort: 'asc', nulls: 'last' } },
        { ingredientName: 'asc' },
      ],
    });
    return items.map((item) => this.toResponse(item));
  }

  /**
   * Adds food. If an item with the same name exists, the amounts are combined
   * (when the units match) and the earlier expiry date is kept.
   */
  async add(
    userId: string,
    dto: AddPantryItemDto,
  ): Promise<PantryItemResponse> {
    const name = tidyName(dto.name);
    const expiry = dto.expiryDate ? new Date(dto.expiryDate) : null;
    const existing = await this.prisma.pantryItem.findUnique({
      where: { userId_ingredientName: { userId, ingredientName: name } },
    });

    const item = existing
      ? await this.prisma.pantryItem.update({
          where: { id: existing.id },
          data: {
            quantity:
              existing.unit === dto.unit
                ? existing.quantity + dto.quantity
                : dto.quantity,
            unit: dto.unit,
            expiryDate: earliest(existing.expiryDate, expiry),
            barcode: dto.barcode ?? existing.barcode,
            brand: dto.brand ?? existing.brand,
            imageUrl: dto.imageUrl ?? existing.imageUrl,
          },
        })
      : await this.prisma.pantryItem.create({
          data: {
            userId,
            ingredientName: name,
            quantity: dto.quantity,
            unit: dto.unit,
            expiryDate: expiry,
            source: dto.source ?? 'manual',
            barcode: dto.barcode,
            brand: dto.brand,
            imageUrl: dto.imageUrl,
          },
        });

    await this.prisma.pantryLog.create({
      data: {
        userId,
        pantryItemId: item.id,
        action: 'add',
        quantityChange: dto.quantity,
        reason: `Added via ${dto.source ?? 'manual'}`,
      },
    });

    return this.toResponse(item);
  }

  async update(
    userId: string,
    itemId: string,
    dto: UpdatePantryItemDto,
  ): Promise<PantryItemResponse> {
    const item = await this.findOwned(userId, itemId);
    const name = dto.name !== undefined ? tidyName(dto.name) : undefined;

    if (name && name !== item.ingredientName) {
      const clash = await this.prisma.pantryItem.findUnique({
        where: { userId_ingredientName: { userId, ingredientName: name } },
      });
      if (clash)
        throw new ConflictException(
          `You already have "${name}" in your pantry.`,
        );
    }

    const updated = await this.prisma.pantryItem.update({
      where: { id: itemId },
      data: {
        ingredientName: name,
        quantity: dto.quantity,
        unit: dto.unit,
        expiryDate:
          dto.expiryDate === undefined
            ? undefined
            : dto.expiryDate
              ? new Date(dto.expiryDate)
              : null,
      },
    });

    if (dto.quantity !== undefined && dto.quantity !== item.quantity) {
      await this.prisma.pantryLog.create({
        data: {
          userId,
          pantryItemId: itemId,
          action: 'adjust',
          quantityChange: dto.quantity - item.quantity,
        },
      });
    }

    return this.toResponse(updated);
  }

  /** Removes an item and returns it, so the app can offer "Undo". */
  async remove(userId: string, itemId: string): Promise<PantryItemResponse> {
    const item = await this.findOwned(userId, itemId);
    // Pantry logs cascade with the item, so there's nothing else to clean up.
    await this.prisma.pantryItem.delete({ where: { id: itemId } });
    return this.toResponse(item);
  }

  private async findOwned(userId: string, itemId: string): Promise<PantryItem> {
    const item = await this.prisma.pantryItem.findUnique({
      where: { id: itemId },
    });
    if (!item || item.userId !== userId)
      throw new NotFoundException('That item is no longer in your pantry.');
    return item;
  }
}
