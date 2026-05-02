import { Injectable, Logger } from '@nestjs/common';
import { FraudCheckInput, FraudCheckResultDto } from './dto/fraud-check.dto';
import { FraudFlag } from './entities/share-deal-conversion.entity';

/**
 * Fraud Check Service
 * Implements anti-cheating logic for Share Deal feature
 *
 * Score thresholds:
 * - >= 70: Auto REJECT
 * - 40-69: FLAG for manual review
 * - < 40: Auto APPROVE
 */
@Injectable()
export class FraudCheckService {
  private readonly logger = new Logger(FraudCheckService.name);

  // Score weights for each fraud signal
  private readonly SCORES = {
    SAME_IP: 100, // Same IP = definite fraud
    SAME_SUBNET_24: 50, // Same /24 subnet = very suspicious
    SAME_SUBNET_16: 20, // Same /16 subnet = somewhat suspicious
    SAME_UA: 30, // Same user agent = suspicious
    SAME_FINGERPRINT: 100, // Same device fingerprint = definite fraud
    SIMILAR_FINGERPRINT: 60, // Similar fingerprint (partial match) = very suspicious
    SAME_CITY_COUNTRY: 20, // Same city + country = warning
    NEAR_LOCATION: 30, // Very close location
    QUICK_CLICK: 20, // Click too fast after link creation
    NO_REFERRER: 10, // No referrer = possibly direct access
    ITEM_MISMATCH: 100, // Item doesn't match = reject
    SHOP_MISMATCH: 100, // Shop doesn't match = reject
    SELF_PURCHASE: 100, // Buyer is the sharer = reject
  };

  // Thresholds
  private readonly REJECT_THRESHOLD = 70;
  private readonly FLAG_THRESHOLD = 40;
  private readonly QUICK_CLICK_MS = 60000; // 1 minute

  /**
   * Main fraud check method
   */
  async checkFraud(input: FraudCheckInput): Promise<FraudCheckResultDto> {
    let score = 0;
    const flags: FraudFlag[] = [];
    const { shareDeal, click, order } = input;

    // Prepare details object
    const details: FraudCheckResultDto['details'] = {
      // IP checks
      isSameIp: false,
      isSameSubnet24: false,
      isSameSubnet16: false,
      sharerIp: shareDeal.sharerIp || 'unknown',
      clickIp: click.ipAddress || 'unknown',

      // Location checks
      isSameCountry: false,
      isSameCity: false,
      sharerCountry: shareDeal.sharerCountry || 'unknown',
      sharerCity: shareDeal.sharerCity || 'unknown',
      clickCountry: click.countryCode || 'unknown',
      clickCity: click.city || 'unknown',

      // Device checks
      isSameUa: false,
      sharerUa: shareDeal.sharerUa || 'unknown',
      clickUa: click.userAgent || 'unknown',

      // Fingerprint checks
      isSameFingerprint: false,
      isSimilarFingerprint: false,
      sharerFingerprint: shareDeal.sharerFingerprint || 'unknown',
      clickFingerprint: click.fingerprint || 'unknown',
      fingerprintSimilarity: 0,

      // Timing checks
      timeDiffMs: 0,
      isQuickClick: false,

      // Referrer check
      hasReferrer: !!click.referrer,
      referrer: click.referrer,

      // Item validation
      itemMatch: true,
      shopMatch: true,
      expectedItemId: shareDeal.itemId,
      expectedShopId: shareDeal.shopId,
      actualItemId: order.itemId,
      actualShopId: order.shopId,
    };

    // ============================================
    // Rule 1: Same IP Check (CRITICAL)
    // ============================================
    if (shareDeal.sharerIp && click.ipAddress) {
      if (shareDeal.sharerIp === click.ipAddress) {
        score += this.SCORES.SAME_IP;
        flags.push('SAME_IP');
        details.isSameIp = true;
        this.logger.warn(`[FRAUD] Same IP detected: ${shareDeal.sharerIp}`);
      } else if (this.isSameSubnet(shareDeal.sharerIp, click.ipAddress, 24)) {
        score += this.SCORES.SAME_SUBNET_24;
        flags.push('SAME_SUBNET_24');
        details.isSameSubnet24 = true;
        this.logger.warn(
          `[FRAUD] Same /24 subnet: ${shareDeal.sharerIp} vs ${click.ipAddress}`,
        );
      } else if (this.isSameSubnet(shareDeal.sharerIp, click.ipAddress, 16)) {
        score += this.SCORES.SAME_SUBNET_16;
        flags.push('SAME_SUBNET_16');
        details.isSameSubnet16 = true;
      }
    }

    // ============================================
    // Rule 2: User Agent Check
    // ============================================
    if (shareDeal.sharerUa && click.userAgent) {
      if (
        this.normalizeUa(shareDeal.sharerUa) ===
        this.normalizeUa(click.userAgent)
      ) {
        score += this.SCORES.SAME_UA;
        flags.push('SAME_UA');
        details.isSameUa = true;
        this.logger.warn(`[FRAUD] Same User-Agent detected`);
      }
    }

    // ============================================
    // Rule 2.5: Device Fingerprint Check (CRITICAL)
    // ============================================
    if (shareDeal.sharerFingerprint && click.fingerprint) {
      const similarity = this.compareFingerprints(
        shareDeal.sharerFingerprint,
        click.fingerprint,
      );
      details.fingerprintSimilarity = similarity;

      if (similarity === 100) {
        // Exact match = same device
        score += this.SCORES.SAME_FINGERPRINT;
        flags.push('SAME_FINGERPRINT');
        details.isSameFingerprint = true;
        this.logger.warn(
          `[FRAUD] Same device fingerprint detected: ${shareDeal.sharerFingerprint}`,
        );
      } else if (similarity >= 67) {
        // Partial match (2/3 parts match) = similar device
        score += this.SCORES.SIMILAR_FINGERPRINT;
        flags.push('SIMILAR_FINGERPRINT');
        details.isSimilarFingerprint = true;
        this.logger.warn(
          `[FRAUD] Similar fingerprint detected: ${similarity}% match`,
        );
      }
    }

    // ============================================
    // Rule 3: Location Check (from Cloudflare headers)
    // ============================================
    if (shareDeal.sharerCountry && click.countryCode) {
      const sameCountry =
        shareDeal.sharerCountry.toUpperCase() ===
        click.countryCode.toUpperCase();
      details.isSameCountry = sameCountry;

      if (sameCountry && shareDeal.sharerCity && click.city) {
        const sameCity =
          this.normalizeCity(shareDeal.sharerCity) ===
          this.normalizeCity(click.city);
        details.isSameCity = sameCity;

        if (sameCity) {
          score += this.SCORES.SAME_CITY_COUNTRY;
          flags.push('SAME_CITY_COUNTRY');
        }
      }
    }

    // ============================================
    // Rule 4: Quick Click Check
    // ============================================
    if (shareDeal.createdAt && click.clickedAt) {
      const timeDiff =
        click.clickedAt.getTime() - shareDeal.createdAt.getTime();
      details.timeDiffMs = timeDiff;

      if (timeDiff < this.QUICK_CLICK_MS && timeDiff >= 0) {
        score += this.SCORES.QUICK_CLICK;
        flags.push('QUICK_CLICK');
        details.isQuickClick = true;
        this.logger.warn(
          `[FRAUD] Quick click: ${timeDiff}ms after link creation`,
        );
      }
    }

    // ============================================
    // Rule 5: No Referrer Check
    // ============================================
    if (!click.referrer || click.referrer.trim() === '') {
      score += this.SCORES.NO_REFERRER;
      flags.push('NO_REFERRER');
    }

    // ============================================
    // Rule 6: Item/Shop Validation (CRITICAL)
    // ============================================
    if (shareDeal.itemId && order.itemId) {
      if (shareDeal.itemId !== order.itemId) {
        score += this.SCORES.ITEM_MISMATCH;
        flags.push('ITEM_MISMATCH');
        details.itemMatch = false;
        this.logger.warn(
          `[FRAUD] Item mismatch: expected ${shareDeal.itemId}, got ${order.itemId}`,
        );
      }
    }

    if (shareDeal.shopId && order.shopId) {
      if (shareDeal.shopId !== order.shopId) {
        score += this.SCORES.SHOP_MISMATCH;
        flags.push('SHOP_MISMATCH');
        details.shopMatch = false;
        this.logger.warn(
          `[FRAUD] Shop mismatch: expected ${shareDeal.shopId}, got ${order.shopId}`,
        );
      }
    }

    // ============================================
    // Rule 7: Self Purchase Check (buyer = sharer)
    // ============================================
    // This would need to be checked by comparing buyer's refCode with sharer's refCode
    // Handled in the main service where we have access to user data

    // Determine action
    let action: 'approve' | 'flag' | 'reject';
    if (score >= this.REJECT_THRESHOLD) {
      action = 'reject';
    } else if (score >= this.FLAG_THRESHOLD) {
      action = 'flag';
    } else {
      action = 'approve';
    }

    this.logger.log(
      `Fraud check result: score=${score}, flags=[${flags.join(',')}], action=${action}`,
    );

    return {
      score,
      flags,
      action,
      details,
    };
  }

  /**
   * Check if two IPs are in the same subnet
   */
  private isSameSubnet(ip1: string, ip2: string, mask: number): boolean {
    try {
      // Handle IPv6 - just return false for now
      if (ip1.includes(':') || ip2.includes(':')) {
        return false;
      }

      const toInt = (ip: string): number => {
        return (
          ip
            .split('.')
            .reduce((acc, octet) => (acc << 8) + parseInt(octet, 10), 0) >>> 0
        );
      };

      const maskBits = ~((1 << (32 - mask)) - 1) >>> 0;
      return (toInt(ip1) & maskBits) === (toInt(ip2) & maskBits);
    } catch {
      return false;
    }
  }

  /**
   * Normalize user agent for comparison
   * Remove version numbers to compare browser type
   */
  private normalizeUa(ua: string): string {
    return ua
      .toLowerCase()
      .replace(/\d+\.\d+(\.\d+)?/g, 'X') // Replace version numbers
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Normalize city name for comparison
   */
  private normalizeCity(city: string): string {
    return city
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .trim();
  }

  /**
   * Compare two device fingerprints and return similarity percentage (0-100)
   * Fingerprint format: "hash1-hash2-hash3"
   */
  private compareFingerprints(fp1: string, fp2: string): number {
    if (!fp1 || !fp2) return 0;
    if (fp1 === fp2) return 100;

    // Split by dash and compare parts
    const parts1 = fp1.split('-');
    const parts2 = fp2.split('-');

    if (parts1.length !== parts2.length) {
      // Different format - just do string comparison
      return fp1 === fp2 ? 100 : 0;
    }

    let matches = 0;
    for (let i = 0; i < parts1.length; i++) {
      if (parts1[i] === parts2[i]) matches++;
    }

    return Math.round((matches / parts1.length) * 100);
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   * Returns distance in kilometers
   */
  calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}
