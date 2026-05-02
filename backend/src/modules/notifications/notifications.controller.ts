import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import {
  NotificationPreferencesService,
  UserPreferencesMap,
} from './notification-preferences.service';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { User } from '@modules/users/entities/user.entity';
import {
  ApiResponseDto,
  PaginatedResponseDto,
  PaginationDto,
} from '@common/dto';
import { UserNotification } from './entities/notification.entity';
import { UpdateNotificationPreferencesDto } from './dto/update-notification-preferences.dto';

/**
 * Notifications Controller
 */
@ApiTags('notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly preferencesService: NotificationPreferencesService,
  ) {}

  /**
   * Get user notifications
   */
  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  @ApiResponse({ status: 200, description: 'Notifications' })
  async getNotifications(
    @CurrentUser() user: User,
    @Query() pagination: PaginationDto,
  ): Promise<ApiResponseDto<PaginatedResponseDto<UserNotification>>> {
    const result = await this.notificationsService.getUserNotifications(
      user.userId,
      pagination.page,
      pagination.limit,
    );
    return ApiResponseDto.success(result);
  }

  /**
   * Get unread count
   */
  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notifications count' })
  @ApiResponse({ status: 200, description: 'Unread count' })
  async getUnreadCount(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<{ count: number }>> {
    const count = await this.notificationsService.getUnreadCount(user.userId);
    return ApiResponseDto.success({ count });
  }

  /**
   * Mark notification as read
   */
  @Put(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiResponse({ status: 200, description: 'Marked as read' })
  async markAsRead(
    @CurrentUser() user: User,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<null>> {
    await this.notificationsService.markAsRead(id, user.userId);
    return ApiResponseDto.success(null, 'Marked as read');
  }

  /**
   * Mark all as read
   */
  @Put('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ status: 200, description: 'All marked as read' })
  async markAllAsRead(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<null>> {
    await this.notificationsService.markAllAsRead(user.userId);
    return ApiResponseDto.success(null, 'All marked as read');
  }

  // ===== NOTIFICATION PREFERENCES =====

  /**
   * Get user notification preferences
   */
  @Get('preferences')
  @ApiOperation({ summary: 'Get notification preferences' })
  @ApiResponse({ status: 200, description: 'Notification preferences' })
  async getPreferences(
    @CurrentUser() user: User,
  ): Promise<ApiResponseDto<UserPreferencesMap>> {
    const prefs = await this.preferencesService.getUserPreferences(user.userId);
    return ApiResponseDto.success(prefs);
  }

  /**
   * Update notification preferences
   */
  @Put('preferences')
  @ApiOperation({ summary: 'Update notification preferences' })
  @ApiResponse({ status: 200, description: 'Updated preferences' })
  async updatePreferences(
    @CurrentUser() user: User,
    @Body() dto: UpdateNotificationPreferencesDto,
  ): Promise<ApiResponseDto<UserPreferencesMap>> {
    const updates: Record<
      string,
      {
        inAppEnabled?: boolean;
        telegramEnabled?: boolean;
        messengerEnabled?: boolean;
      }
    > = {};

    if (dto.cashback) {
      updates['cashback'] = dto.cashback;
    }
    if (dto.withdrawal) {
      updates['withdrawal'] = dto.withdrawal;
    }
    if (dto.system) {
      updates['system'] = dto.system;
    }
    if (dto.promotion) {
      updates['promotion'] = dto.promotion;
    }

    const prefs = await this.preferencesService.updatePreferences(
      user.userId,
      updates,
    );
    return ApiResponseDto.success(prefs, 'Preferences updated');
  }
}
