import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AddShoppingItemDto, UpdateShoppingItemDto } from './dtos/shopping.dto';

@Injectable()
export class ShoppingListService {
    constructor(private prisma: PrismaService) { }

    async getShoppingList(userId: string) {
        let list = await this.prisma.shoppingList.findUnique({
            where: { userId },
            include: {
                items: {
                    orderBy: { createdAt: 'desc' },
                },
            },
        });

        if (!list) {
            list = await this.prisma.shoppingList.create({
                data: {
                    userId,
                },
                include: {
                    items: true,
                },
            });
        }

        return list;
    }

    async addItem(userId: string, dto: AddShoppingItemDto) {
        const list = await this.getShoppingList(userId);

        return this.prisma.shoppingItem.create({
            data: {
                listId: list.id,
                name: dto.name,
                quantity: dto.quantity,
                unit: dto.unit,
                category: dto.category,
            },
        });
    }

    async updateItem(userId: string, itemId: string, dto: UpdateShoppingItemDto) {
        // verifying item belongs to user list
        const item = await this.prisma.shoppingItem.findUnique({
            where: { id: itemId },
            include: { list: true },
        });

        if (!item || item.list.userId !== userId) {
            throw new NotFoundException('Shopping item not found');
        }

        return this.prisma.shoppingItem.update({
            where: { id: itemId },
            data: {
                name: dto.name,
                quantity: dto.quantity,
                unit: dto.unit,
                checked: dto.checked,
                category: dto.category,
            },
        });
    }

    async removeItem(userId: string, itemId: string) {
        const item = await this.prisma.shoppingItem.findUnique({
            where: { id: itemId },
            include: { list: true },
        });

        if (!item || item.list.userId !== userId) {
            throw new NotFoundException('Shopping item not found');
        }

        return this.prisma.shoppingItem.delete({
            where: { id: itemId },
        });
    }

    async clearCheckedItems(userId: string) {
        const list = await this.getShoppingList(userId);
        return this.prisma.shoppingItem.deleteMany({
            where: {
                listId: list.id,
                checked: true,
            },
        });
    }
}
