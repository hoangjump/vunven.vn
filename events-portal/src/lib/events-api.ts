/**
 * Events-specific API — minigames, events, leaderboard, history.
 * Uses the shared axios instance from ./api.ts for auth.
 */
import api from './api';

// ─── Types ─────────────────────────────────────────────

export interface GameEvent {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  type: string;
  status: string;
  bannerUrl: string | null;
  thumbnailUrl: string | null;
  startDate: string;
  endDate: string;
  totalBudgetXu: number;
  spentXu: number;
  maxPlaysPerDay: number;
  playCostXu: number;
  isFeatured: boolean;
  totalPlays: number;
  totalParticipants: number;
  minigames: Minigame[];
  prizes: EventPrize[];
}

export interface Minigame {
  id: number;
  eventId: number;
  name: string;
  gameType: string;
  instructions: string | null;
  thumbnailUrl: string | null;
  isActive: boolean;
  gameConfig: Record<string, unknown>;
  prizeConfig: Record<string, unknown>;
}

export interface EventPrize {
  id: number;
  label: string;
  xuAmount: number;
  probability: number;
  color: string | null;
  type: string;
}

export interface PlayResult {
  playId: number;
  status: string;
  result?: {
    won: boolean;
    xuAmount: number;
    prizeLabel: string;
    resultData: Record<string, unknown>;
  };
  gameConfig?: Record<string, unknown>;
}

export interface LeaderboardEntry {
  userId: number;
  totalXu: number;
  totalPlays: number;
}

export interface CheckinWeekDay {
  date: string;
  dayLabel: string;
  checked: boolean;
  isToday: boolean;
  xu: number;
  bonusXu: number;
}

export interface CheckinStatus {
  today: string;
  checkedInToday: boolean;
  currentStreak: number;
  clickStatus: string | null;
  clickLink: string | null;
  completedToday: number;
  maxMissions: number;
  missionXu: number;
  pendingXu: number;
  weekDays: CheckinWeekDay[];
  nextMilestone: { day: number; xu: number } | null;
  streakBonuses: Record<number, number>;
}

export interface CheckinResult {
  success: boolean;
  message: string;
  data: {
    xuEarned: number;
    bonusXu: number;
    streakCount: number;
    streakBonus: { day: number; xu: number } | null;
    newBalance: number;
  };
}

// ─── API Functions ─────────────────────────────────────

export const eventsApi = {
  getActiveEvents: async (): Promise<GameEvent[]> => {
    const { data } = await api.get('/events/active');
    return data.data;
  },

  getEventBySlug: async (slug: string): Promise<GameEvent> => {
    const { data } = await api.get(`/events/slug/${slug}`);
    return data.data;
  },

  play: async (minigameId: number, clientSeed?: string): Promise<PlayResult> => {
    const { data } = await api.post('/minigames/play', { minigameId, clientSeed });
    return data.data;
  },

  submitScore: async (playId: number, score: number, gameData?: Record<string, unknown>): Promise<{
    playId: number;
    score: number;
    xuReward: number;
    message: string;
  }> => {
    const { data } = await api.post('/minigames/submit-score', { playId, score, gameData });
    return data.data;
  },

  getLeaderboard: async (params?: {
    eventId?: number;
    minigameId?: number;
    period?: string;
    limit?: number;
  }): Promise<LeaderboardEntry[]> => {
    const { data } = await api.get('/minigames/leaderboard', { params });
    return data.data;
  },

  getHistory: async (page = 1, limit = 20) => {
    const { data } = await api.get('/minigames/history', { params: { page, limit } });
    return data;
  },

  // ─── Daily Check-in ──────────────────────────────────

  getCheckinStatus: async (): Promise<CheckinStatus> => {
    const { data } = await api.get('/daily-checkin/status');
    return data.data;
  },

  generateCheckinLink: async (): Promise<{ affiliateLink: string; subId3: string }> => {
    const { data } = await api.post('/daily-checkin/generate-link');
    return data.data;
  },

  verifyCheckin: async (): Promise<{
    confirmed: boolean;
    pendingXu: number;
    bonusXu: number;
    streakCount: number;
    clickStatus: string;
    missionNumber: number;
    completedToday: number;
    maxMissions: number;
    message?: string;
  }> => {
    const { data } = await api.post('/daily-checkin/verify');
    return { ...data.data, message: data.message };
  },

  /** @deprecated — legacy compat, use generateCheckinLink */
  checkin: async (): Promise<CheckinResult> => {
    const { data } = await api.post('/daily-checkin');
    return data;
  },
};
