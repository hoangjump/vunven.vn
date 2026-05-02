import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationPreference } from './entities/notification-preference.entity';
import { NotificationType } from '@common/interfaces';

/**
 * Preference channels returned to callers
 */
export interface NotificationChannels {
  inApp: boolean;
  telegram: boolean;
  messenger: boolean;
  email: boolean;
}

/**
 * All preferences for a user, keyed by notification type
 */
export interface UserPreferencesMap {
  cashback: NotificationChannels;
  withdrawal: NotificationChannels;
  system: NotificationChannels;
  promotion: NotificationChannels;
}

const ALL_TYPES: string[] = [
  NotificationType.CASHBACK,
  NotificationType.WITHDRAWAL,
  NotificationType.SYSTEM,
  NotificationType.PROMOTION,
];

const DEFAULT_CHANNELS: NotificationChannels = {
  inApp: true,
  telegram: true,
  messenger: true,
  email: true,
};

/**
 * Notification Preferences Service
 * Manages per-user, per-type channel preferences
 */
@Injectable()
export class NotificationPreferencesService {
  private readonly logger = new Logger(NotificationPreferencesService.name);

  constructor(
    @InjectRepository(NotificationPreference)
    private readonly prefRepository: Repository<NotificationPreference>,
  ) {}

  /**
   * Get all preferences for a user
   * Returns defaults for types without explicit preferences
   */
  async getUserPreferences(userId: number): Promise<UserPreferencesMap> {
    const prefs = await this.prefRepository.find({ where: { userId } });

    const map: UserPreferencesMap = {
      cashback: { ...DEFAULT_CHANNELS },
      withdrawal: { ...DEFAULT_CHANNELS },
      system: { ...DEFAULT_CHANNELS },
      promotion: { ...DEFAULT_CHANNELS },
    };

    // Override with user's saved preferences
    for (const pref of prefs) {
      const key = pref.notificationType as keyof UserPreferencesMap;
      if (map[key]) {
        map[key] = {
          inApp: pref.inAppEnabled,
          telegram: pref.telegramEnabled,
          messenger: pref.messengerEnabled,
          email: pref.emailEnabled,
        };
      }
    }

    return map;
  }

  /**
   * Get channels for a specific notification type
   * Used by NotificationsService before sending
   */
  async getChannelsForType(
    userId: number,
    type: NotificationType,
  ): Promise<NotificationChannels> {
    const pref = await this.prefRepository.findOne({
      where: { userId, notificationType: type },
    });

    if (!pref) {
      return { ...DEFAULT_CHANNELS };
    }

    return {
      inApp: pref.inAppEnabled,
      telegram: pref.telegramEnabled,
      messenger: pref.messengerEnabled,
      email: pref.emailEnabled,
    };
  }

  /**
   * Update preferences for a user
   * Upserts preferences for each provided type
   */
  async updatePreferences(
    userId: number,
    updates: Partial<
      Record<
        string,
        {
          inAppEnabled?: boolean;
          telegramEnabled?: boolean;
          messengerEnabled?: boolean;
          emailEnabled?: boolean;
        }
      >
    >,
  ): Promise<UserPreferencesMap> {
    for (const [type, channels] of Object.entries(updates)) {
      if (!ALL_TYPES.includes(type) || !channels) continue;

      let pref = await this.prefRepository.findOne({
        where: { userId, notificationType: type },
      });

      if (pref) {
        // Update existing
        if (channels.inAppEnabled !== undefined)
          pref.inAppEnabled = channels.inAppEnabled;
        if (channels.telegramEnabled !== undefined)
          pref.telegramEnabled = channels.telegramEnabled;
        if (channels.messengerEnabled !== undefined)
          pref.messengerEnabled = channels.messengerEnabled;
        if (channels.emailEnabled !== undefined)
          pref.emailEnabled = channels.emailEnabled;
        await this.prefRepository.save(pref);
      } else {
        // Create new with defaults + overrides
        pref = this.prefRepository.create({
          userId,
          notificationType: type,
          inAppEnabled: channels.inAppEnabled ?? true,
          telegramEnabled: channels.telegramEnabled ?? true,
          messengerEnabled: channels.messengerEnabled ?? true,
          emailEnabled: channels.emailEnabled ?? true,
        });
        await this.prefRepository.save(pref);
      }
    }

    return this.getUserPreferences(userId);
  }
}
