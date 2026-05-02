import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ChatZonesRepository } from './chat-zones.repository';
import { ApiResponseDto } from '@common/dto';

class CreateChatZoneDto {
  name: string;
  slug: string;
  description?: string;
  iconEmoji?: string;
  isActive?: boolean;
  sortOrder?: number;
}

@ApiTags('Admin - Chat Zones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('admin/chat-zones')
export class AdminChatZonesController {
  constructor(private readonly chatZonesRepository: ChatZonesRepository) {}

  @Get()
  @ApiOperation({ summary: 'Get all chat zones for admin' })
  async getAllZones(): Promise<ApiResponseDto<any>> {
    const zones = await this.chatZonesRepository.findAllForAdmin();
    return ApiResponseDto.success(zones);
  }

  @Get(':id/messages')
  @ApiOperation({ summary: 'Get messages for a zone' })
  async getZoneMessages(
    @Param('id', ParseIntPipe) zoneId: number,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '100',
  ): Promise<ApiResponseDto<any>> {
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 100;
    const messages = await this.chatZonesRepository.findMessagesForAdmin(
      zoneId,
      pageNum,
      limitNum,
    );
    return ApiResponseDto.success(messages);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new chat zone' })
  async createZone(
    @Body() dto: CreateChatZoneDto,
  ): Promise<ApiResponseDto<any>> {
    const zone = await this.chatZonesRepository.createZone(dto);
    return ApiResponseDto.success(zone);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a chat zone' })
  async updateZone(
    @Param('id', ParseIntPipe) zoneId: number,
    @Body() dto: Partial<CreateChatZoneDto>,
  ): Promise<ApiResponseDto<any>> {
    const zone = await this.chatZonesRepository.updateZone(zoneId, dto);
    return ApiResponseDto.success(zone);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a chat zone' })
  async deleteZone(
    @Param('id', ParseIntPipe) zoneId: number,
  ): Promise<ApiResponseDto<any>> {
    await this.chatZonesRepository.deleteZone(zoneId);
    return ApiResponseDto.success(null, 'Chat zone deleted successfully');
  }

  @Delete('messages/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a message' })
  async deleteMessage(
    @Param('id', ParseIntPipe) messageId: number,
  ): Promise<ApiResponseDto<any>> {
    await this.chatZonesRepository.deleteMessage(messageId);
    return ApiResponseDto.success(null, 'Message deleted successfully');
  }
}
