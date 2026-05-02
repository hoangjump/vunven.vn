import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import {
  CreateMobileExtensionDto,
  GenerateFacebookOfferLinkDto,
  QueryMobileExtensionsDto,
  UpdateMobileExtensionDto,
} from './dto/mobile-extension.dto';
import { MobileExtensionsService } from './mobile-extensions.service';

@ApiTags('mobile-extensions')
@Controller()
export class MobileExtensionsController {
  constructor(private readonly service: MobileExtensionsService) {}

  @Get('mobile/extensions')
  async findActive(@Query() query: QueryMobileExtensionsDto) {
    const items = await this.service.findActiveForMobile(query);
    return { success: true, data: items };
  }

  @Get('mobile/extensions/facebook-offer')
  async getFacebookOffer(@Query('platform') platform?: string) {
    const data = await this.service.getFacebookOfferContent(platform || 'ios');
    return { success: true, data };
  }

  @Post('mobile/extensions/facebook-offer/generate-link')
  async generateFacebookOfferLink(@Body() dto: GenerateFacebookOfferLinkDto) {
    return this.service.generateFacebookOfferLink(dto);
  }

  @Get('admin/mobile-extensions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async findAll() {
    const items = await this.service.findAll();
    return { success: true, data: items };
  }

  @Post('admin/mobile-extensions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async create(@Body() dto: CreateMobileExtensionDto) {
    const item = await this.service.create(dto);
    return { success: true, data: item };
  }

  @Put('admin/mobile-extensions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMobileExtensionDto,
  ) {
    const item = await this.service.update(id, dto);
    return { success: true, data: item };
  }

  @Delete('admin/mobile-extensions/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Đã xoá mục mở rộng' };
  }
}
