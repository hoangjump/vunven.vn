/**
 * User Rank Constants and Configuration
 * Defines the ranking system for cashback platform users
 */

export enum UserRankCode {
  TRAINEE = 'trainee', // Tập Sự
  EXPERT = 'expert', // Cao Thủ
  ELITE = 'elite', // Tinh Anh
  CHAMPION = 'champion', // Quán Quân
  MASTER = 'master', // Bậc Thầy
}

export interface RankConfig {
  code: UserRankCode;
  name: string;
  nameVi: string;
  minOrders: number;
  cashbackMinPercent: number;
  cashbackMaxPercent: number;
  cashbackWeightLow: number;
  cashbackWeightHigh: number;
  weightFactor: number;
  badgeColor: string;
  badgeIcon: string;
  avgCashback: number;
  companyRetention: number;
  cashbackBonus: number; // Bonus % compared to base rank
}

/**
 * Rank Configuration
 * - Company retains 70-80% of commission
 * - Higher ranks get better cashback rates
 * - Weighted distribution favors lower end of range
 */
export const RANK_CONFIGS: Record<UserRankCode, RankConfig> = {
  [UserRankCode.TRAINEE]: {
    code: UserRankCode.TRAINEE,
    name: 'Trainee',
    nameVi: 'Tập Sự',
    minOrders: 0,
    cashbackMinPercent: 18,
    cashbackMaxPercent: 28,
    cashbackWeightLow: 18,
    cashbackWeightHigh: 23,
    weightFactor: 0.7,
    badgeColor: '#A0522D',
    badgeIcon: '🟤',
    avgCashback: 20,
    companyRetention: 80,
    cashbackBonus: 0,
  },
  [UserRankCode.EXPERT]: {
    code: UserRankCode.EXPERT,
    name: 'Expert',
    nameVi: 'Cao Thủ',
    minOrders: 5,
    cashbackMinPercent: 20,
    cashbackMaxPercent: 30,
    cashbackWeightLow: 20,
    cashbackWeightHigh: 25,
    weightFactor: 0.7,
    badgeColor: '#22C55E',
    badgeIcon: '🟢',
    avgCashback: 22,
    companyRetention: 78,
    cashbackBonus: 2,
  },
  [UserRankCode.ELITE]: {
    code: UserRankCode.ELITE,
    name: 'Elite',
    nameVi: 'Tinh Anh',
    minOrders: 20,
    cashbackMinPercent: 22,
    cashbackMaxPercent: 32,
    cashbackWeightLow: 23,
    cashbackWeightHigh: 27,
    weightFactor: 0.7,
    badgeColor: '#3B82F6',
    badgeIcon: '🔵',
    avgCashback: 25,
    companyRetention: 75,
    cashbackBonus: 4,
  },
  [UserRankCode.CHAMPION]: {
    code: UserRankCode.CHAMPION,
    name: 'Champion',
    nameVi: 'Quán Quân',
    minOrders: 50,
    cashbackMinPercent: 25,
    cashbackMaxPercent: 35,
    cashbackWeightLow: 25,
    cashbackWeightHigh: 30,
    weightFactor: 0.7,
    badgeColor: '#8B5CF6',
    badgeIcon: '🟣',
    avgCashback: 27,
    companyRetention: 73,
    cashbackBonus: 7,
  },
  [UserRankCode.MASTER]: {
    code: UserRankCode.MASTER,
    name: 'Master',
    nameVi: 'Bậc Thầy',
    minOrders: 100,
    cashbackMinPercent: 28,
    cashbackMaxPercent: 38,
    cashbackWeightLow: 28,
    cashbackWeightHigh: 33,
    weightFactor: 0.7,
    badgeColor: '#EAB308',
    badgeIcon: '🟡',
    avgCashback: 30,
    companyRetention: 70,
    cashbackBonus: 10,
  },
};

/**
 * Get rank by order count
 */
export function getRankByOrders(totalOrders: number): RankConfig {
  const ranks = Object.values(RANK_CONFIGS).sort(
    (a, b) => b.minOrders - a.minOrders,
  );

  for (const rank of ranks) {
    if (totalOrders >= rank.minOrders) {
      return rank;
    }
  }

  return RANK_CONFIGS[UserRankCode.TRAINEE];
}

/**
 * Get next rank info
 */
export function getNextRank(currentRankCode: UserRankCode): RankConfig | null {
  const rankOrder = [
    UserRankCode.TRAINEE,
    UserRankCode.EXPERT,
    UserRankCode.ELITE,
    UserRankCode.CHAMPION,
    UserRankCode.MASTER,
  ];

  const currentIndex = rankOrder.indexOf(currentRankCode);
  if (currentIndex === -1 || currentIndex === rankOrder.length - 1) {
    return null;
  }

  return RANK_CONFIGS[rankOrder[currentIndex + 1]];
}

/**
 * Calculate weighted random cashback percentage
 * Uses a weighted distribution that favors the lower end of the range
 */
export function calculateWeightedCashbackPercent(
  rankConfig: RankConfig,
): number {
  const {
    cashbackMinPercent,
    cashbackMaxPercent,
    cashbackWeightLow,
    cashbackWeightHigh,
    weightFactor,
  } = rankConfig;

  const random = Math.random();
  let result: number;

  // weightFactor probability: use weighted range (more common)
  // (1 - weightFactor) probability: use full range (less common but can get higher)
  if (random < weightFactor) {
    // Weighted range - more likely outcome
    result =
      cashbackWeightLow +
      Math.random() * (cashbackWeightHigh - cashbackWeightLow);
  } else {
    // Full range - lucky users can get higher values
    result =
      cashbackMinPercent +
      Math.random() * (cashbackMaxPercent - cashbackMinPercent);
  }

  return Math.round(result * 100) / 100;
}
