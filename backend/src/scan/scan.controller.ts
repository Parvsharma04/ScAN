import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AddToPantryDto,
  ScanBarcodeDto,
  ScanImageDto,
  ScanResponseDto,
} from './dtos/scan.dto';
import { ScanService } from './scan.service';

@Controller('scan')
@UseGuards(JwtAuthGuard)
export class ScanController {
  constructor(private scanService: ScanService) {}

  /**
   * POST /scan/barcode
   * Scan a product by barcode
   */
  @Post('barcode')
  async scanBarcode(
    @Request() req: any,
    @Body() dto: ScanBarcodeDto,
  ): Promise<ScanResponseDto> {
    if (!dto.barcode) {
      throw new BadRequestException('Barcode is required');
    }

    return this.scanService.scanBarcode(req.user.userId, dto);
  }

  /**
   * POST /scan/image
   * Scan a product by image (labels/text detection)
   */
  @Post('image')
  async scanImage(
    @Request() req: any,
    @Body() dto: ScanImageDto,
  ): Promise<ScanResponseDto> {
    if (!dto.imageBase64) {
      throw new BadRequestException('Image is required');
    }

    return this.scanService.scanImage(req.user.userId, dto);
  }

  /**
   * POST /pantry/items
   * Add item to pantry (from scan or manual)
   */
  @Post('/pantry/add')
  async addToPantry(@Request() req: any, @Body() dto: AddToPantryDto) {
    return this.scanService.addToPantry(req.user.userId, dto);
  }

  /**
   * GET /pantry/items
   * Get all pantry items for user
   */
  @Get('pantry')
  async getPantry(@Request() req: any) {
    return this.scanService.getPantry(req.user.userId);
  }

  /**
   * PATCH /pantry/items/:id
   * Update pantry item quantity
   */
  @Patch('pantry/:id')
  async updatePantryItem(
    @Request() req: any,
    @Param('id') itemId: string,
    @Body() body: { quantityChange: number; action: 'consume' | 'adjust' | 'expire' },
  ) {
    if (body.quantityChange === undefined) {
      throw new BadRequestException('quantityChange is required');
    }
    if (!body.action) {
      throw new BadRequestException('action is required');
    }

    return this.scanService.updatePantryItem(
      req.user.userId,
      itemId,
      body.quantityChange,
      body.action,
    );
  }

  /**
   * DELETE /pantry/items/:id
   * Remove item from pantry
   */
  @Delete('pantry/:id')
  async removePantryItem(@Request() req: any, @Param('id') itemId: string) {
    return this.scanService.removePantryItem(req.user.userId, itemId);
  }
}
