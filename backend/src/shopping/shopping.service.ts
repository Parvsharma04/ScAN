import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ShoppingItem } from '@prisma/client';
import { tidyName } from '../common/ingredients';
import { PrismaService } from '../database/prisma.service';
import { PantryService } from '../pantry/pantry.service';
import {
  AddShoppingItemDto,
  ShoppingItemResponse,
  ShoppingListResponse,
  UpdateShoppingItemDto,
} from './dtos/shopping.dto';

const toResponse = (item: ShoppingItem): ShoppingItemResponse => ({
  id: item.id,
  name: item.name,
  quantity: item.quantity,
  checked: item.checked,
  createdAt: item.createdAt,
});

/** Reads a number out of free text like "2", "500 g" or "1.5kg". Defaults to 1. */
export function parseQuantity(text: string | null): {
  quantity: number;
  unit: string;
} {
  const match = text
    ?.trim()
    .toLowerCase()
    .match(/^(\d+(?:\.\d+)?)\s*(pcs|g|kg|ml|l)?\b/);
  if (!match) return { quantity: 1, unit: 'pcs' };
  return { quantity: Number(match[1]) || 1, unit: match[2] ?? 'pcs' };
}

@Injectable()
export class ShoppingListService {
  private readonly logger = new Logger('Shopping');

  constructor(
    private readonly prisma: PrismaService,
    private readonly pantry: PantryService,
  ) {}

  /** Unchecked items first, newest on top. */
  async list(userId: string): Promise<ShoppingListResponse> {
    const listId = await this.listId(userId);
    const items = await this.prisma.shoppingItem.findMany({
      where: { listId },
      orderBy: [{ checked: 'asc' }, { createdAt: 'desc' }],
    });
    return { items: items.map(toResponse) };
  }

  /** Adds an item. If the same thing is already on the list (unchecked), returns that instead of a duplicate. */
  async add(
    userId: string,
    dto: AddShoppingItemDto,
  ): Promise<ShoppingItemResponse> {
    const listId = await this.listId(userId);
    const name = tidyName(dto.name);
    const existing = await this.prisma.shoppingItem.findFirst({
      where: {
        listId,
        checked: false,
        name: { equals: name, mode: 'insensitive' },
      },
    });
    if (existing) {
      if (!dto.quantity) return toResponse(existing);
      return toResponse(
        await this.prisma.shoppingItem.update({
          where: { id: existing.id },
          data: { quantity: dto.quantity },
        }),
      );
    }
    const item = await this.prisma.shoppingItem.create({
      data: { listId, name, quantity: dto.quantity?.trim() || null },
    });
    return toResponse(item);
  }

  /** Adds several items at once (e.g. a recipe's missing ingredients). Skips duplicates. */
  async addMany(
    userId: string,
    names: string[],
  ): Promise<ShoppingListResponse> {
    const unique = [
      ...new Map(
        names
          .map((n) => tidyName(n))
          .filter(Boolean)
          .map((n) => [n.toLowerCase(), n]),
      ).values(),
    ];
    for (const name of unique) await this.add(userId, { name });
    return this.list(userId);
  }

  async update(
    userId: string,
    itemId: string,
    dto: UpdateShoppingItemDto,
  ): Promise<ShoppingItemResponse> {
    await this.findOwned(userId, itemId);
    const item = await this.prisma.shoppingItem.update({
      where: { id: itemId },
      data: {
        name: dto.name !== undefined ? tidyName(dto.name) : undefined,
        quantity:
          dto.quantity !== undefined ? dto.quantity.trim() || null : undefined,
        checked: dto.checked,
      },
    });
    return toResponse(item);
  }

  async remove(userId: string, itemId: string): Promise<ShoppingItemResponse> {
    const item = await this.findOwned(userId, itemId);
    await this.prisma.shoppingItem.delete({ where: { id: itemId } });
    return toResponse(item);
  }

  async clearChecked(userId: string): Promise<{ removed: number }> {
    const listId = await this.listId(userId);
    const result = await this.prisma.shoppingItem.deleteMany({
      where: { listId, checked: true },
    });
    return { removed: result.count };
  }

  /** "I bought these": moves every checked item into the pantry and off the list. */
  async moveCheckedToPantry(userId: string): Promise<{ moved: number }> {
    const listId = await this.listId(userId);
    const checked = await this.prisma.shoppingItem.findMany({
      where: { listId, checked: true },
    });
    let moved = 0;
    for (const item of checked) {
      const { quantity, unit } = parseQuantity(item.quantity);
      try {
        await this.pantry.add(userId, {
          name: item.name,
          quantity,
          unit,
          source: 'shopping',
        });
        await this.prisma.shoppingItem.delete({ where: { id: item.id } });
        moved++;
      } catch (error) {
        this.logger.warn(
          `Could not move "${item.name}" to pantry: ${(error as Error).message}`,
        );
      }
    }
    return { moved };
  }

  private async listId(userId: string): Promise<string> {
    const list = await this.prisma.shoppingList.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });
    return list.id;
  }

  private async findOwned(
    userId: string,
    itemId: string,
  ): Promise<ShoppingItem> {
    const item = await this.prisma.shoppingItem.findFirst({
      where: { id: itemId, list: { userId } },
    });
    if (!item)
      throw new NotFoundException('That item is no longer on your list.');
    return item;
  }
}
