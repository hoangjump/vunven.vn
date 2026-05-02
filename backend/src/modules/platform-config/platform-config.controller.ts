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
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PlatformConfigService } from './platform-config.service';
import { CreatePlatformConfigDto } from './dto/create-platform-config.dto';
import { UpdatePlatformConfigDto } from './dto/update-platform-config.dto';
import { UpdateAiSocialPushConfigDto } from './dto/ai-social-push-config.dto';
import { QueryPlatformConfigDto } from './dto/query-platform-config.dto';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '@modules/auth/guards/roles.guard';
import { Roles } from '@modules/auth/decorators/roles.decorator';
import { ApiResponseDto } from '@common/dto';

/**
 * Platform Config Controller
 * Handles platform configuration API endpoints (Admin only)
 */
@ApiTags('admin/platform-config')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
@Controller('admin/platform-config')
export class PlatformConfigController {
  constructor(private readonly platformConfigService: PlatformConfigService) {}

  /**
   * Create new platform config
   */
  @Post()
  @ApiOperation({ summary: 'Create new platform configuration' })
  @ApiResponse({
    status: 201,
    description: 'Platform config created successfully',
  })
  @ApiResponse({ status: 409, description: 'Platform already exists' })
  async create(
    @Body() createDto: CreatePlatformConfigDto,
  ): Promise<ApiResponseDto<unknown>> {
    const config = await this.platformConfigService.create(createDto);
    return ApiResponseDto.success(
      config,
      'Platform config created successfully',
    );
  }

  /**
   * Get all platform configs
   */
  @Get()
  @ApiOperation({ summary: 'Get all platform configurations' })
  @ApiResponse({ status: 200, description: 'List of platform configs' })
  async findAll(
    @Query() query: QueryPlatformConfigDto,
  ): Promise<ApiResponseDto<unknown>> {
    const filters: any = {};

    if (query.platform) {
      filters.platform = query.platform;
    }
    if (query.isActive !== undefined) {
      filters.isActive = query.isActive === 'true';
    }
    if (query.verificationStatus) {
      filters.verificationStatus = query.verificationStatus;
    }

    const configs = await this.platformConfigService.findAll(filters);
    return ApiResponseDto.success(configs);
  }

  /**
   * Get active platform configs
   */
  @Get('active')
  @ApiOperation({ summary: 'Get all active platform configurations' })
  @ApiResponse({ status: 200, description: 'List of active platform configs' })
  async getActive(): Promise<ApiResponseDto<unknown>> {
    const configs = await this.platformConfigService.getActiveConfigs();
    return ApiResponseDto.success(configs);
  }

  @Get('ai-social-push')
  @ApiOperation({ summary: 'Get AI social push runtime settings' })
  async getAiSocialPush(): Promise<ApiResponseDto<unknown>> {
    const settings = await this.platformConfigService.getAiSocialPushSettings();
    return ApiResponseDto.success(settings);
  }

  @Put('ai-social-push')
  @ApiOperation({ summary: 'Update AI social push runtime settings' })
  async updateAiSocialPush(
    @Body() dto: UpdateAiSocialPushConfigDto,
  ): Promise<ApiResponseDto<unknown>> {
    const settings =
      await this.platformConfigService.updateAiSocialPushSettings(dto);
    return ApiResponseDto.success(settings, 'AI social push settings updated');
  }

  /**
   * Get platform config by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get platform configuration by ID' })
  @ApiResponse({ status: 200, description: 'Platform config details' })
  @ApiResponse({ status: 404, description: 'Platform config not found' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const config = await this.platformConfigService.findOne(id);
    return ApiResponseDto.success(config);
  }

  /**
   * Update platform config
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update platform configuration' })
  @ApiResponse({
    status: 200,
    description: 'Platform config updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Platform config not found' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdatePlatformConfigDto,
  ): Promise<ApiResponseDto<unknown>> {
    const config = await this.platformConfigService.update(id, updateDto);
    return ApiResponseDto.success(
      config,
      'Platform config updated successfully',
    );
  }

  /**
   * Delete platform config
   */
  @Delete(':id')
  @ApiOperation({ summary: 'Delete platform configuration' })
  @ApiResponse({
    status: 200,
    description: 'Platform config deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Platform config not found' })
  async remove(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<null>> {
    await this.platformConfigService.remove(id);
    return ApiResponseDto.success(null, 'Platform config deleted successfully');
  }

  /**
   * Verify platform credentials
   */
  @Post(':id/verify')
  @ApiOperation({ summary: 'Verify platform credentials' })
  @ApiResponse({ status: 200, description: 'Verification result' })
  @ApiResponse({ status: 404, description: 'Platform config not found' })
  async verify(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ApiResponseDto<unknown>> {
    const result = await this.platformConfigService.verify(id);
    return ApiResponseDto.success(result);
  }
}
