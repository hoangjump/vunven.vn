import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SavedProductsService } from './saved-products.service';
import { CreateSavedProductDto } from './dto/create-saved-product.dto';

@Controller('saved-products')
@UseGuards(JwtAuthGuard)
export class SavedProductsController {
  constructor(private readonly service: SavedProductsService) {}

  @Post()
  async save(@Req() req: any, @Body() dto: CreateSavedProductDto) {
    const product = await this.service.saveProduct(req.user.userId, dto);
    return { success: true, data: product };
  }

  @Get()
  async getMyProducts(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('platform') platform?: string,
    @Query('limit') limit?: string,
  ) {
    const result = await this.service.getUserProducts(
      req.user.userId,
      Number(page) || 1,
      platform,
      Number(limit) || 20,
    );
    return { success: true, data: result };
  }

  @Patch(':id')
  async update(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { name?: string; imageUrl?: string },
  ) {
    const product = await this.service.updateProduct(
      req.user.userId,
      Number(id),
      body,
    );
    return { success: true, data: product };
  }

  @Delete(':id')
  async delete(@Req() req: any, @Param('id') id: string) {
    await this.service.deleteProduct(req.user.userId, Number(id));
    return { success: true, message: 'Đã xóa sản phẩm' };
  }
}
