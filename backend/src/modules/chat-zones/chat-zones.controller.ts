import {
  Controller,
  Get,
  Param,
  Query,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ChatZonesService } from './chat-zones.service';
import { MessageHistoryQueryDto } from './dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { ApiResponseDto } from '@common/dto/api-response.dto';
import { ModerationService } from '@modules/moderation/moderation.service';

/**
 * Chat Zones Controller
 * REST endpoints for chat zones (rooms and message history)
 */
@ApiTags('Chat Zones')
@Controller('chat-zones')
export class ChatZonesController {
  constructor(
    private readonly chatZonesService: ChatZonesService,
    private readonly moderationService: ModerationService,
  ) {}

  /**
   * Get all chat rooms
   */
  @Get('rooms')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all chat rooms' })
  @ApiResponse({ status: 200, description: 'Rooms retrieved successfully' })
  async getAllRooms() {
    const rooms = await this.chatZonesService.getAllRooms();
    return ApiResponseDto.success(rooms, 'Rooms retrieved successfully');
  }

  /**
   * Get single room
   */
  @Get('rooms/:roomId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get single chat room by ID' })
  @ApiResponse({ status: 200, description: 'Room retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async getRoom(@Param('roomId', ParseIntPipe) roomId: number) {
    const room = await this.chatZonesService.getRoomById(roomId);
    return ApiResponseDto.success(room, 'Room retrieved successfully');
  }

  /**
   * Get message history for a room
   */
  @Get('rooms/:roomId/messages')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get message history for a room' })
  @ApiResponse({ status: 200, description: 'Messages retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Room not found' })
  async getMessageHistory(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Query() query: MessageHistoryQueryDto,
    @Req() req: any,
  ) {
    const rawMessages = await this.chatZonesService.getMessageHistory(
      roomId,
      query,
    );
    const blockedUserIds = await this.moderationService.getBlockedUserIds(
      req.user.userId,
    );
    const blocked = new Set(blockedUserIds);
    const messages = rawMessages.filter((msg) => !blocked.has(msg.userId));
    // Transform messages to include userName, userRole and userAvatar
    const transformedMessages = messages.map((msg) => ({
      id: msg.id,
      roomId: msg.roomId,
      userId: msg.userId,
      userName: msg.user?.fullName || 'Anonymous',
      userRole: msg.user?.role || 'user',
      userAvatar: msg.user?.avatar || null,
      content: msg.content,
      imageUrl: msg.imageUrl,
      createdAt: msg.createdAt,
    }));
    return ApiResponseDto.success(
      { messages: transformedMessages, total: messages.length },
      'Messages retrieved successfully',
    );
  }

  /**
   * Get online users in a room
   */
  @Get('rooms/:roomId/online')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get online users in a room' })
  @ApiResponse({
    status: 200,
    description: 'Online users retrieved successfully',
  })
  async getOnlineUsers(@Param('roomId', ParseIntPipe) roomId: number) {
    const userIds = await this.chatZonesService.getOnlineUsers(roomId);
    const count = await this.chatZonesService.getOnlineCount(roomId);
    return ApiResponseDto.success(
      { userIds, count },
      'Online users retrieved successfully',
    );
  }
}
