import { ApiProperty } from '@nestjs/swagger';
import { FraudFlag } from '../entities/share-deal-conversion.entity';

/**
 * Fraud check result
 */
export class FraudCheckResultDto {
  @ApiProperty({ description: 'Fraud score (0-100)' })
  score: number;

  @ApiProperty({ description: 'Detected fraud flags' })
  flags: FraudFlag[];

  @ApiProperty({ description: 'Recommended action' })
  action: 'approve' | 'flag' | 'reject';

  @ApiProperty({ description: 'Detailed check results' })
  details: {
    // IP checks
    isSameIp: boolean;
    isSameSubnet24: boolean;
    isSameSubnet16: boolean;
    sharerIp: string;
    clickIp: string;

    // Location checks
    isSameCountry: boolean;
    isSameCity: boolean;
    sharerCountry: string;
    sharerCity: string;
    clickCountry: string;
    clickCity: string;

    // Device checks
    isSameUa: boolean;
    sharerUa: string;
    clickUa: string;

    // Fingerprint checks
    isSameFingerprint: boolean;
    isSimilarFingerprint: boolean;
    sharerFingerprint: string;
    clickFingerprint: string;
    fingerprintSimilarity: number; // 0-100

    // Timing checks
    timeDiffMs: number;
    isQuickClick: boolean;

    // Referrer check
    hasReferrer: boolean;
    referrer: string | null;

    // Item validation
    itemMatch: boolean;
    shopMatch: boolean;
    expectedItemId: number | null;
    expectedShopId: number | null;
    actualItemId: number | null;
    actualShopId: number | null;
  };
}

/**
 * Fraud check input
 */
export interface FraudCheckInput {
  shareDeal: {
    sharerUserId: number;
    sharerIp: string | null;
    sharerCountry: string | null;
    sharerCity: string | null;
    sharerUa: string | null;
    sharerFingerprint: string | null;
    itemId: number | null;
    shopId: number | null;
    createdAt: Date;
  };

  click: {
    ipAddress: string | null;
    countryCode: string | null;
    city: string | null;
    userAgent: string | null;
    fingerprint: string | null;
    referrer: string | null;
    clickedAt: Date;
  };

  order: {
    itemId: number | null;
    shopId: number | null;
    buyerRefCode?: string;
  };
}
