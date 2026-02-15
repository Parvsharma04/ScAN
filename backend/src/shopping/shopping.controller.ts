import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ShoppingListService } from './shopping.service';
import { AddShoppingItemDto, UpdateShoppingItemDto } from './dtos/shopping.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../auth/decorators/user.decorator';

@Controller('shopping')
@UseGuards(JwtAuthGuard)
export class ShoppingListController {
    constructor(private readonly shoppingService: ShoppingListService) { }

    @Get()
    getShoppingList(@User('id') userId: string) {
        return this.shoppingService.getShoppingList(userId);
    }

    @Post('items')
    addItem(@User('id') userId: string, @Body() dto: AddShoppingItemDto) {
        return this.shoppingService.addItem(userId, dto);
    }

    @Patch('items/:id')
    updateItem(
        @User('id') userId: string,
        @Param('id') itemId: string,
        @Body() dto: UpdateShoppingItemDto,
    ) {
        return this.shoppingService.updateItem(userId, itemId, dto);
    }

    @Delete('items/:id')
    removeItem(@User('id') userId: string, @Param('id') itemId: string) {
        return this.shoppingService.removeItem(userId, itemId);
    }

    @Delete('items')
    clearCheckedItems(@User('id') userId: string, @Query('checked') checked: string) {
        if (checked === 'true') {
            return this.shoppingService.clearCheckedItems(userId);
        }
    }
}
