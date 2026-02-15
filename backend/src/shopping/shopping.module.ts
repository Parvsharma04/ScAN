import { Module } from '@nestjs/common';
import { ShoppingListService } from './shopping.service';
import { ShoppingListController } from './shopping.controller';
import { DatabaseModule } from '../database/database.module';

@Module({
    imports: [DatabaseModule],
    controllers: [ShoppingListController],
    providers: [ShoppingListService],
    exports: [ShoppingListService],
})
export class ShoppingModule { }
