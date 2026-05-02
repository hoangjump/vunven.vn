import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { BannersService } from './banners.service';
import { CreateBannerDto, UpdateBannerDto } from './dto/banner.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { ApiResponseDto } from '@common/dto';

@ApiTags('banners')
@Controller()
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  // ── Public ──

  @Get('banners')
  @ApiOperation({ summary: 'Get active banners (public)' })
  async getActiveBanners(@Query('platform') platform?: string) {
    const banners = await this.bannersService.getActiveBanners(platform);
    return ApiResponseDto.success(banners);
  }

  @Post('banners/:id/click')
  @ApiOperation({ summary: 'Track banner click' })
  async trackClick(@Param('id', ParseIntPipe) id: number) {
    await this.bannersService.trackClick(id);
    return ApiResponseDto.success(null, 'Click tracked');
  }

  // ── Admin ──

  @Get('admin/banners')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Admin: List all banners' })
  async adminList() {
    const banners = await this.bannersService.findAll();
    return ApiResponseDto.success(banners);
  }

  @Post('admin/banners')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Admin: Create banner' })
  async adminCreate(@Body() dto: CreateBannerDto, @Req() req: any) {
    const banner = await this.bannersService.create(dto, req.user?.userId);
    return ApiResponseDto.success(banner, 'Banner created');
  }

  @Put('admin/banners/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Admin: Update banner' })
  async adminUpdate(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBannerDto,
  ) {
    const banner = await this.bannersService.update(id, dto);
    return ApiResponseDto.success(banner, 'Banner updated');
  }

  @Delete('admin/banners/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiOperation({ summary: 'Admin: Delete banner' })
  async adminDelete(@Param('id', ParseIntPipe) id: number) {
    await this.bannersService.remove(id);
    return ApiResponseDto.success(null, 'Banner deleted');
  }
}
