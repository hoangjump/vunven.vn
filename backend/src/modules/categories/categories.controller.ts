import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { Category } from './entities/category.entity';
import { ApiResponseDto } from '@common/dto';
import { Public } from '@modules/auth/decorators/public.decorator';

/**
 * Categories Controller
 * Handles category-related endpoints
 */
@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  /**
   * Get all categories
   */
  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all categories' })
  @ApiResponse({ status: 200, description: 'List of categories' })
  async findAll(): Promise<ApiResponseDto<Category[]>> {
    const categories = await this.categoriesService.findAll();
    return ApiResponseDto.success(categories);
  }

  /**
   * Get category by ID
   */
  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get category by ID' })
  @ApiResponse({ status: 200, description: 'Category details' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<Category | null>> {
    const category = await this.categoriesService.findById(id);
    return ApiResponseDto.success(category);
  }
}
