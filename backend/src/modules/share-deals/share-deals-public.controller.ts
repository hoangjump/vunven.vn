import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ShareDealsService } from './share-deals.service';

/**
 * Public Share Deals Controller
 * Public APIs that don't require authentication
 */
@ApiTags('share-deals')
@Controller('share-deals')
export class ShareDealsPublicController {
  constructor(private readonly shareDealsService: ShareDealsService) {}

  /**
   * Get Share Deal feature status (public endpoint)
   * Frontend uses this to show "coming soon" message when feature is disabled
   */
  @Get('status')
  @ApiOperation({
    summary: 'Get Share Deal feature status',
    description:
      'Check if Share Deal feature is enabled. No authentication required.',
  })
  @ApiResponse({
    status: 200,
    description: 'Feature status',
    schema: {
      type: 'object',
      properties: {
        enabled: { type: 'boolean' },
        message: { type: 'string' },
      },
    },
  })
  async getFeatureStatus(): Promise<{
    enabled: boolean;
    message: string;
  }> {
    const settings = await this.shareDealsService.getFeatureSettings();
    return {
      enabled: settings.enabled,
      message: settings.enabled
        ? 'Share Deal feature is active'
        : 'Chức năng Share Deal đang được phát triển. Vui lòng quay lại sau!',
    };
  }
}
