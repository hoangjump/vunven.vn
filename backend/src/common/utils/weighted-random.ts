/**
 * Weighted Random Cashback Calculator
 *
 * Tính % cashback random trong khoảng [min, max] với weight nghiêng về min.
 *
 * Algorithm: Sử dụng power distribution
 * - weightFactor = 0: Hoàn toàn random đều
 * - weightFactor = 0.5: Hơi nghiêng về min
 * - weightFactor = 0.7: Nghiêng rõ rệt về min (recommended)
 * - weightFactor = 1.0: Gần như luôn là min
 *
 * @example
 * // Shopee trả 15,000đ commission (100%)
 * // Config: min=40%, max=70%, weight=0.7
 * // => Đa số user nhận 40-50%, ít user may mắn nhận 60-70%
 * const percentage = calculateWeightedCashback(40, 70, 0.7);
 * const userCashback = 15000 * (percentage / 100); // VD: 6,000đ - 10,500đ
 */

/**
 * Calculate weighted random cashback percentage
 *
 * @param min - Minimum cashback percentage (e.g., 40)
 * @param max - Maximum cashback percentage (e.g., 70)
 * @param weightFactor - How much to skew towards min (0.0 - 1.0)
 *                       Higher = more users get closer to min
 * @returns Random percentage between min and max, skewed towards min
 */
export function calculateWeightedCashback(
  min: number,
  max: number,
  weightFactor: number = 0.7,
): number {
  // Validate inputs
  if (min > max) {
    [min, max] = [max, min]; // Swap if wrong order
  }

  if (min === max) {
    return min;
  }

  // Clamp weight factor
  weightFactor = Math.max(0, Math.min(1, weightFactor));

  // Generate random number [0, 1]
  const random = Math.random();

  // Apply power distribution to skew towards 0
  // Formula: y = x^(1 + weightFactor * exponent)
  // Higher exponent = more skew towards 0 (which maps to min)
  const exponent = 1 + weightFactor * 3; // Range: 1 to 4
  const skewedRandom = Math.pow(random, exponent);

  // Map to [min, max] range
  const range = max - min;
  const result = min + skewedRandom * range;

  // Round to 2 decimal places
  return Math.round(result * 100) / 100;
}

/**
 * Calculate the actual cashback amount from commission
 *
 * @param commissionAmount - Total commission from platform (e.g., 15000)
 * @param min - Minimum cashback percentage
 * @param max - Maximum cashback percentage
 * @param weightFactor - Weight factor for random distribution
 * @returns Object with percentage used and actual amount
 */
export function calculateWeightedCashbackAmount(
  commissionAmount: number,
  min: number,
  max: number,
  weightFactor: number = 0.7,
): { percentage: number; amount: number; platformProfit: number } {
  const percentage = calculateWeightedCashback(min, max, weightFactor);
  const amount = Math.round(commissionAmount * (percentage / 100));
  const platformProfit = commissionAmount - amount;

  return {
    percentage,
    amount,
    platformProfit,
  };
}

/**
 * Generate distribution statistics for preview
 * Useful for showing admin what the distribution will look like
 *
 * @param min - Minimum cashback percentage
 * @param max - Maximum cashback percentage
 * @param weightFactor - Weight factor
 * @param samples - Number of samples for simulation (default: 10000)
 * @returns Distribution statistics
 */
export function simulateCashbackDistribution(
  min: number,
  max: number,
  weightFactor: number,
  samples: number = 10000,
): {
  average: number;
  median: number;
  distribution: { range: string; percentage: number }[];
} {
  const results: number[] = [];

  for (let i = 0; i < samples; i++) {
    results.push(calculateWeightedCashback(min, max, weightFactor));
  }

  // Sort for median
  results.sort((a, b) => a - b);

  // Calculate average
  const average = results.reduce((sum, val) => sum + val, 0) / samples;

  // Calculate median
  const median = results[Math.floor(samples / 2)];

  // Calculate distribution buckets
  const range = max - min;
  const bucketSize = range / 3;
  const buckets = {
    low: 0, // min to min+bucketSize
    mid: 0, // middle third
    high: 0, // max-bucketSize to max
  };

  for (const result of results) {
    if (result < min + bucketSize) {
      buckets.low++;
    } else if (result < min + 2 * bucketSize) {
      buckets.mid++;
    } else {
      buckets.high++;
    }
  }

  return {
    average: Math.round(average * 100) / 100,
    median: Math.round(median * 100) / 100,
    distribution: [
      {
        range: `${min.toFixed(0)}-${(min + bucketSize).toFixed(0)}%`,
        percentage: Math.round((buckets.low / samples) * 100),
      },
      {
        range: `${(min + bucketSize).toFixed(0)}-${(min + 2 * bucketSize).toFixed(0)}%`,
        percentage: Math.round((buckets.mid / samples) * 100),
      },
      {
        range: `${(min + 2 * bucketSize).toFixed(0)}-${max.toFixed(0)}%`,
        percentage: Math.round((buckets.high / samples) * 100),
      },
    ],
  };
}

export default {
  calculateWeightedCashback,
  calculateWeightedCashbackAmount,
  simulateCashbackDistribution,
};
