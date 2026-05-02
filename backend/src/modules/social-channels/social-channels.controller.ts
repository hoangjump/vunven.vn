import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { SocialChannelsService } from './social-channels.service';
import {
  CreateSocialChannelDto,
  UpdateSocialChannelDto,
} from './dto/social-channel.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';

@Controller('social-channels')
export class SocialChannelsController {
  constructor(private readonly service: SocialChannelsService) {}

  /** Public — danh sách kênh active cho frontend */
  @Get()
  async findAllPublic() {
    const channels = await this.service.findAllPublic();
    return { success: true, data: channels };
  }

  /** Admin — tất cả kênh */
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async findAll() {
    const channels = await this.service.findAll();
    return { success: true, data: channels };
  }

  /** Admin — tạo kênh */
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async create(@Body() dto: CreateSocialChannelDto) {
    const channel = await this.service.create(dto);
    return { success: true, data: channel };
  }

  /** Admin — cập nhật */
  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSocialChannelDto,
  ) {
    const channel = await this.service.update(id, dto);
    return { success: true, data: channel };
  }

  /** Admin — xoá */
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('super_admin', 'admin')
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.service.remove(id);
    return { success: true, message: 'Đã xoá kênh' };
  }
}
