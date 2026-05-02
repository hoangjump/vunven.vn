import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for URL click analytics response
 */
export class UrlAnalyticsDto {
  @ApiProperty({ description: 'Short code', example: 'aB3xY7z' })
  shortCode: string;

  @ApiProperty({ description: 'Original URL' })
  originalUrl: string;

  @ApiPropertyOptional({ description: 'Title' })
  title?: string;

  @ApiProperty({ description: 'Total click count', example: 1234 })
  totalClicks: number;

  @ApiProperty({ description: 'Unique visitors (by IP)', example: 890 })
  uniqueVisitors: number;

  @ApiProperty({ description: 'Created date' })
  createdAt: Date;
}

/**
 * DTO for daily click statistics
 */
export class DailyClickStatsDto {
  @ApiProperty({ description: 'Date', example: '2026-02-01' })
  date: string;

  @ApiProperty({ description: 'Click count for the day', example: 150 })
  clicks: number;

  @ApiProperty({ description: 'Unique visitors for the day', example: 120 })
  uniqueVisitors: number;
}

/**
 * DTO for detailed analytics response
 */
export class DetailedAnalyticsDto extends UrlAnalyticsDto {
  @ApiProperty({
    description: 'Daily click statistics',
    type: [DailyClickStatsDto],
  })
  dailyStats: DailyClickStatsDto[];

  @ApiProperty({ description: 'Top referrers' })
  topReferrers: { referrer: string; count: number }[];

  @ApiProperty({ description: 'Device breakdown' })
  deviceBreakdown: { device: string; count: number; percentage: number }[];

  @ApiProperty({ description: 'Browser breakdown' })
  browserBreakdown: { browser: string; count: number; percentage: number }[];

  @ApiProperty({ description: 'Country breakdown' })
  countryBreakdown: { country: string; count: number; percentage: number }[];
}

/**
 * DTO for top URLs response
 */
export class TopUrlDto {
  @ApiProperty({ description: 'URL ID', example: 1 })
  urlId: number;

  @ApiProperty({ description: 'Short code', example: 'aB3xY7z' })
  shortCode: string;

  @ApiProperty({ description: 'Original URL' })
  originalUrl: string;

  @ApiPropertyOptional({ description: 'Title' })
  title?: string;

  @ApiProperty({ description: 'Total click count', example: 1234 })
  clickCount: number;

  @ApiProperty({ description: 'Created date' })
  createdAt: Date;
}
