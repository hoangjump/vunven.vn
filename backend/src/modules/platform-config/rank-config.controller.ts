import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  UseGuards,
  Query,
  ParseIntPipe,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RankConfigService } from './rank-config.service';
import { RankConfig } from './entities/rank-config.entity';

@ApiTags('admin/rank-config')
@ApiBearerAuth()
@Controller('admin/rank-config')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('super_admin')
export class RankConfigController {
  constructor(private readonly rankConfigService: RankConfigService) {}

  @Get()
  @ApiOperation({ summary: 'Get all rank configurations' })
  @ApiResponse({ status: 200, description: 'Return all rank configs' })
  async findAll(): Promise<RankConfig[]> {
    return this.rankConfigService.findAll();
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active rank configurations' })
  @ApiResponse({ status: 200, description: 'Return active rank configs' })
  async findActive(): Promise<RankConfig[]> {
    return this.rankConfigService.findActive();
  }

  @Get('simulate')
  @ApiOperation({
    summary: 'Simulate cashback distribution for given orders count',
  })
  @ApiQuery({
    name: 'orders',
    required: true,
    type: Number,
    description: 'Number of completed orders',
  })
  @ApiQuery({
    name: 'samples',
    required: false,
    type: Number,
    description: 'Number of samples (default: 1000)',
  })
  @ApiResponse({ status: 200, description: 'Return simulation results' })
  async simulateByOrders(
    @Query('orders', ParseIntPipe) orders: number,
    @Query('samples') samplesStr?: string,
  ) {
    const samples = samplesStr ? parseInt(samplesStr) : 1000;
    if (!Number.isFinite(samples) || samples < 1 || samples > 10000) {
      throw new BadRequestException('samples must be between 1 and 10000');
    }
    const rank = await this.rankConfigService.getRankByOrders(orders);

    // Run simulation
    const results: number[] = [];
    for (let i = 0; i < samples; i++) {
      results.push(this.rankConfigService.calculateWeightedCashback(rank));
    }

    // Calculate statistics
    const sum = results.reduce((a, b) => a + b, 0);
    const avg = sum / samples;
    const min = Math.min(...results);
    const max = Math.max(...results);

    // Distribution buckets (by 0.5% increments)
    const distribution: Record<string, number> = {};
    for (const r of results) {
      const bucket = (Math.floor(r * 2) / 2).toFixed(1);
      distribution[bucket] = (distribution[bucket] || 0) + 1;
    }

    return {
      rank: {
        code: rank.code,
        nameVi: rank.nameVi,
        colorHex: rank.colorHex,
      },
      samples,
      average: Math.round(avg * 100) / 100,
      min: Math.round(min * 100) / 100,
      max: Math.round(max * 100) / 100,
      distribution,
    };
  }

  @Put('bulk')
  @ApiOperation({ summary: 'Bulk update rank configurations' })
  @ApiBody({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'Rank ID' },
          cashbackMinPercent: { type: 'number' },
          cashbackMaxPercent: { type: 'number' },
          cashbackWeightLow: { type: 'number' },
          cashbackWeightHigh: { type: 'number' },
          weightFactor: { type: 'number' },
          minOrders: { type: 'number' },
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Rank configs updated' })
  async bulkUpdateEndpoint(
    @Body() updates: RankConfig[],
  ): Promise<RankConfig[]> {
    return this.rankConfigService.bulkUpdate(updates);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update rank configuration by ID' })
  @ApiResponse({ status: 200, description: 'Rank config updated' })
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateData: Partial<RankConfig>,
  ): Promise<RankConfig> {
    const config = await this.rankConfigService.updateById(id, updateData);
    if (!config) {
      throw new BadRequestException('Rank config not found');
    }
    return config;
  }

  @Put()
  @ApiOperation({ summary: 'Bulk update rank configurations (root)' })
  @ApiBody({
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'Rank ID' },
          cashbackMinPercent: { type: 'number' },
          cashbackMaxPercent: { type: 'number' },
          cashbackWeightLow: { type: 'number' },
          cashbackWeightHigh: { type: 'number' },
          weightFactor: { type: 'number' },
          minOrders: { type: 'number' },
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Rank configs updated' })
  async bulkUpdate(@Body() updates: RankConfig[]): Promise<RankConfig[]> {
    return this.rankConfigService.bulkUpdate(updates);
  }

  @Get('refresh-cache')
  @ApiOperation({ summary: 'Force refresh rank config cache' })
  @ApiResponse({ status: 200, description: 'Cache refreshed' })
  async refreshCache(): Promise<{ message: string }> {
    await this.rankConfigService.refreshCache();
    return { message: 'Cache refreshed successfully' };
  }
}
