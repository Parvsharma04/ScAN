import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AddPantryItemDto,
  PantryItemResponse,
  UpdatePantryItemDto,
} from './dtos/pantry.dto';
import { PantryService } from './pantry.service';

@Controller('pantry')
@UseGuards(JwtAuthGuard)
export class PantryController {
  constructor(private readonly pantry: PantryService) {}

  @Get()
  list(@User('id') userId: string): Promise<PantryItemResponse[]> {
    return this.pantry.list(userId);
  }

  @Post()
  add(
    @User('id') userId: string,
    @Body() dto: AddPantryItemDto,
  ): Promise<PantryItemResponse> {
    return this.pantry.add(userId, dto);
  }

  @Patch(':id')
  update(
    @User('id') userId: string,
    @Param('id') id: string,
    @Body() dto: UpdatePantryItemDto,
  ): Promise<PantryItemResponse> {
    return this.pantry.update(userId, id, dto);
  }

  @Delete(':id')
  remove(
    @User('id') userId: string,
    @Param('id') id: string,
  ): Promise<PantryItemResponse> {
    return this.pantry.remove(userId, id);
  }
}
