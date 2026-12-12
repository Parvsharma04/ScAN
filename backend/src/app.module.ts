import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AuthModule } from './auth/auth.module';
import { AppConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { LlmModule } from './llm/llm.module';
import { LoggerModule } from './logger/logger.module';
import { PantryModule } from './pantry/pantry.module';
import { RecipeModule } from './recipe/recipe.module';
import { ScanModule } from './scan/scan.module';
import { ShoppingModule } from './shopping/shopping.module';

@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    LoggerModule,
    LlmModule,
    AuthModule,
    PantryModule,
    ScanModule,
    RecipeModule,
    ShoppingModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
