import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AddShoppingItemDto,
  AddShoppingItemsDto,
  ShoppingItemResponse,
  ShoppingListResponse,
  UpdateShoppingItemDto,
} from './dtos/shopping.dto';
import { ShoppingListService } from './shopping.service';

@Controller('shopping')
@UseGuards(JwtAuthGuard)
export class ShoppingListController {
  constructor(private readonly shopping: ShoppingListService) {}

  @Get()
  list(@User('id') userId: string): Promise<ShoppingListResponse> {
    return this.shopping.list(userId);
  }

  @Post('items')
  add(
    @User('id') userId: string,
    @Body() dto: AddShoppingItemDto,
  ): Promise<ShoppingItemResponse> {
    return this.shopping.add(userId, dto);
  }

  @Post('items/bulk')
  addMany(
    @User('id') userId: string,
    @Body() dto: AddShoppingItemsDto,
  ): Promise<ShoppingListResponse> {
    return this.shopping.addMany(userId, dto.names);
  }

  @Patch('items/:id')
  update(
    @User('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdateShoppingItemDto,
  ): Promise<ShoppingItemResponse> {
    return this.shopping.update(userId, id, dto);
  }

  @Delete('items/:id')
  remove(
    @User('id') userId: string,
    @Param('id') id: string,
  ): Promise<ShoppingItemResponse> {
    return this.shopping.remove(userId, id);
  }

  @Delete('checked')
  clearChecked(@User('id') userId: string): Promise<{ removed: number }> {
    return this.shopping.clearChecked(userId);
  }

  @Post('checked/to-pantry')
  @HttpCode(200)
  moveCheckedToPantry(@User('id') userId: string): Promise<{ moved: number }> {
    return this.shopping.moveCheckedToPantry(userId);
  }
}
