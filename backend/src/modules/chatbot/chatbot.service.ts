import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { ChatbotRepository } from './chatbot.repository';
import { ChatbotSession } from './entities/chatbot-session.entity';
import { UsersService } from '@modules/users/users.service';
import { MerchantsService } from '@modules/merchants/merchants.service';
import { ReferralService } from '@modules/referral/referral.service';
import { CoinsService } from '@modules/coins/coins.service';

/**
 * Chatbot Service
 * Shared business logic for Messenger and Telegram bots
 */
@Injectable()
export class ChatbotService {
  constructor(
    private readonly chatbotRepository: ChatbotRepository,
    private readonly usersService: UsersService,
    private readonly merchantsService: MerchantsService,
    private readonly referralService: ReferralService,
    @Inject(forwardRef(() => CoinsService))
    private readonly coinsService: CoinsService,
  ) {}

  /**
   * Get user session by platform
   */
  async getSession(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
  ): Promise<ChatbotSession | null> {
    return this.chatbotRepository.findByPlatformUserId(
      platform,
      platformUserId,
    );
  }

  /**
   * Create new session
   */
  async createSession(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
    userId: number,
  ): Promise<ChatbotSession> {
    return this.chatbotRepository.create({
      platform,
      platformUserId,
      userId,
      isActive: true,
    });
  }

  /**
   * Check if user is logged in
   */
  async isLoggedIn(
    platform: 'messenger' | 'telegram',
    platformUserId: string,
  ): Promise<boolean> {
    return this.chatbotRepository.isUserLoggedIn(platform, platformUserId);
  }

  /**
   * Get user balance info (in hạt gạo)
   */
  async getUserBalance(userId: number): Promise<{
    balance: number;
    pendingBalance: number;
    vndEquivalent: number;
  }> {
    const balanceInfo = await this.coinsService.getBalanceWithInfo(userId);
    return {
      balance: balanceInfo.coinBalance,
      pendingBalance: balanceInfo.pendingCoins,
      vndEquivalent: balanceInfo.vndEquivalent,
    };
  }

  /**
   * Get user referral info
   */
  async getUserReferralInfo(userId: number): Promise<{
    referralCode: string;
    referralCount: number;
    referralEarnings: number;
  }> {
    const stats = await this.referralService.getUserReferralStats(userId);
    return {
      referralCode: stats.referralCode,
      referralCount: stats.totalReferrals,
      referralEarnings: stats.totalEarnings + stats.pendingEarnings,
    };
  }

  /**
   * Get top merchants for chatbot menu
   */
  async getTopMerchants(limit = 10): Promise<any[]> {
    const merchants = await this.merchantsService.findAll({
      page: 1,
      limit,
    });
    return merchants.data || [];
  }

  /**
   * Format currency for Vietnamese
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount);
  }

  /**
   * Format hạt gạo (coin) amount
   */
  formatXu(amount: number): string {
    return `${amount.toLocaleString('vi-VN')} hạt gạo`;
  }

  /**
   * Generate menu text for chatbot
   */
  generateMenuText(isLoggedIn: boolean): string {
    if (isLoggedIn) {
      return `🎉 Chào mừng bạn đến với VunVen!

Chọn một trong các tùy chọn sau:`;
    }

    return `👋 Xin chào! Tôi là bot VunVen.

Để sử dụng đầy đủ tính năng, vui lòng đăng nhập.`;
  }

  /**
   * Generate balance message
   */
  generateBalanceMessage(
    balance: number,
    pendingBalance: number,
    vndEquivalent?: number,
  ): string {
    return `💰 Thông tin tích hạt gạo của bạn:

✅ Số dư khả dụng: ${this.formatXu(balance)}
⏳ Đang chờ xác nhận: ${this.formatXu(pendingBalance)}${
      vndEquivalent
        ? `
💵 Quy đổi: ~${this.formatCurrency(vndEquivalent)}`
        : ''
    }

💡 Mua sắm qua Vun Vén để nhận thêm hạt gạo thưởng!`;
  }

  /**
   * Generate merchant list message
   */
  generateMerchantListMessage(merchants: any[]): string {
    if (merchants.length === 0) {
      return '😢 Hiện chưa có merchant nào.';
    }

    let message = '🛒 Top Merchants hạt gạo cao:\n\n';

    merchants.slice(0, 10).forEach((merchant, index) => {
      message += `${index + 1}. ${merchant.name}\n`;
      message += `   💰 Hạt gạo thưởng: ${merchant.cashbackRate}%\n`;
      if (merchant.description) {
        message += `   📝 ${merchant.description.substring(0, 50)}...\n`;
      }
      message += '\n';
    });

    message += '👆 Nhấn vào merchant để mua sắm và nhận hạt gạo!';

    return message;
  }

  /**
   * Generate help message
   */
  generateHelpMessage(): string {
    return `📚 Hướng dẫn nhận hạt gạo:

1️⃣ Đăng nhập vào VunVen
2️⃣ Copy link sản phẩm (Shopee, Lazada, TikTok Shop)
3️⃣ Dán vào ô tạo link nhận hạt gạo
4️⃣ Nhấn mở link và mua hàng
5️⃣ Hạt gạo thưởng sẽ được cộng vào tài khoản

⚠️ Lưu ý:
- Không sử dụng mã giảm giá từ nguồn khác
- Hoàn thành thanh toán trong 1 phiên
- Thời gian xác nhận: 7-60 ngày

📞 Cần hỗ trợ? Liên hệ trong app!`;
  }

  /**
   * Generate referral message
   */
  generateReferralMessage(
    referralCode: string,
    referralCount: number,
    referralEarnings: number,
  ): string {
    const frontendUrl = 'https://vunven.vn';
    return `🎁 Chương trình giới thiệu bạn bè:

📋 Mã giới thiệu của bạn: ${referralCode}
🔗 Link giới thiệu: ${frontendUrl}?ref=${referralCode}

📊 Thống kê:
👥 Đã giới thiệu: ${referralCount} người
💰 Hoa hồng nhận được: ${this.formatCurrency(referralEarnings)}

💡 Chia sẻ link để nhận hoa hồng khi bạn bè mua sắm!`;
  }
}
