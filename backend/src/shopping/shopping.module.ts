import { Module } from '@nestjs/common';
import { PantryModule } from '../pantry/pantry.module';
import { ShoppingListController } from './shopping.controller';
import { ShoppingListService } from './shopping.service';

@Module({
  imports: [PantryModule],
  controllers: [ShoppingListController],
  providers: [ShoppingListService],
})
export class ShoppingModule {}
