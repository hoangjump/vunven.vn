import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as Handlebars from 'handlebars';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;
  private templates: Map<string, Handlebars.TemplateDelegate> = new Map();
  private baseTemplate: Handlebars.TemplateDelegate | null = null;

  private readonly fromName: string;
  private readonly fromEmail: string;
  private readonly replyTo: string;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    this.fromName = this.configService.get<string>(
      'EMAIL_FROM_NAME',
      'Vun Vén',
    );
    this.fromEmail = this.configService.get<string>(
      'EMAIL_FROM_EMAIL',
      'noreply@vunven.vn',
    );
    this.replyTo = this.configService.get<string>(
      'EMAIL_REPLY_TO',
      'support@vunven.vn',
    );

    const smtpHost = this.configService.get<string>('SMTP_HOST', '');
    this.enabled = !!smtpHost;
  }

  onModuleInit() {
    // Setup SMTP transporter
    const host = this.configService.get<string>('SMTP_HOST', '');
    if (!host) {
      this.logger.warn('SMTP_HOST not configured — email sending disabled');
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: this.configService.get<number>('SMTP_PORT', 587),
      secure: this.configService.get<string>('SMTP_SECURE', 'false') === 'true',
      auth: {
        user: this.configService.get<string>('SMTP_USER', ''),
        pass: this.configService.get<string>('SMTP_PASS', ''),
      },
    });

    this.logger.log(`Email transporter ready: ${host}`);

    // Load templates
    this.loadTemplates();
  }

  private loadTemplates() {
    const templatesDir = path.join(__dirname, 'templates');
    if (!fs.existsSync(templatesDir)) {
      this.logger.warn(`Templates directory not found: ${templatesDir}`);
      return;
    }

    // Register partials (base layout)
    const basePath = path.join(templatesDir, 'base.hbs');
    if (fs.existsSync(basePath)) {
      this.baseTemplate = Handlebars.compile(
        fs.readFileSync(basePath, 'utf-8'),
      );
    }

    // Load all .hbs files
    const files = fs
      .readdirSync(templatesDir)
      .filter((f) => f.endsWith('.hbs') && f !== 'base.hbs');
    for (const file of files) {
      const name = file.replace('.hbs', '');
      const content = fs.readFileSync(path.join(templatesDir, file), 'utf-8');
      this.templates.set(name, Handlebars.compile(content));
      this.logger.log(`Loaded email template: ${name}`);
    }
  }

  // ==========================================
  // CORE SEND
  // ==========================================

  async send(
    to: string,
    subject: string,
    templateName: string,
    data: Record<string, unknown> = {},
  ): Promise<boolean> {
    if (!this.enabled || !this.transporter) {
      this.logger.warn(`Email not sent (disabled): ${subject} → ${to}`);
      return false;
    }

    try {
      // Render template
      const template = this.templates.get(templateName);
      let html: string;

      if (template) {
        const body = template({ ...data, year: new Date().getFullYear() });
        // Wrap in base layout if available
        html = this.baseTemplate
          ? this.baseTemplate({
              body,
              subject,
              year: new Date().getFullYear(),
              ...data,
            })
          : body;
      } else {
        // Fallback: raw HTML or plain text
        html = (data.html as string) || `<p>${subject}</p>`;
      }

      await this.transporter.sendMail({
        from: `"${this.fromName}" <${this.fromEmail}>`,
        replyTo: this.replyTo,
        to,
        subject,
        html,
      });

      this.logger.log(`Email sent: "${subject}" → ${to}`);
      return true;
    } catch (error) {
      this.logger.error(`Email failed: "${subject}" → ${to}: ${error.message}`);
      return false;
    }
  }

  // ==========================================
  // CONVENIENCE METHODS
  // ==========================================

  async sendWelcome(email: string, name: string): Promise<boolean> {
    return this.send(email, 'Chào mừng bạn đến với Vun Vén! 🎉', 'welcome', {
      name,
    });
  }

  async sendPasswordReset(
    email: string,
    name: string,
    resetUrl: string,
  ): Promise<boolean> {
    return this.send(email, 'Đặt lại mật khẩu Vun Vén', 'password-reset', {
      name,
      resetUrl,
    });
  }

  async sendCashbackConfirmed(
    email: string,
    data: {
      name: string;
      amount: string;
      merchant: string;
      orderDate: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `Hạt gạo thưởng ${data.amount} đã được xác nhận! 💰`,
      'cashback-confirmed',
      data,
    );
  }

  async sendWithdrawalUpdate(
    email: string,
    data: {
      name: string;
      amount: string;
      status: string;
      bankName?: string;
    },
  ): Promise<boolean> {
    const statusLabels: Record<string, string> = {
      pending: 'Đang xử lý',
      processing: 'Đang chuyển',
      completed: 'Thành công',
      rejected: 'Bị từ chối',
    };
    return this.send(
      email,
      `Cập nhật đổi thưởng: ${statusLabels[data.status] || data.status}`,
      'withdrawal-status',
      {
        ...data,
        statusLabel: statusLabels[data.status] || data.status,
      },
    );
  }

  async sendOrderSync(
    email: string,
    data: {
      name: string;
      ordersCount: number;
      totalCommission: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `${data.ordersCount} đơn hàng mới được đồng bộ`,
      'order-sync',
      data,
    );
  }

  async sendPartnerWelcome(
    email: string,
    data: {
      name: string;
      tier: string;
      nickname: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      'Chào mừng đối tác VunVen Partner! 🤝',
      'partner-welcome',
      data,
    );
  }

  async sendLicenseActivated(
    email: string,
    data: {
      name: string;
      tier: string;
      licenseKey: string;
      billingCycle: string;
      expiresAt: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `Gói ${data.tier} đã được kích hoạt! 🔓`,
      'license-activated',
      data,
    );
  }

  async sendTierUpgraded(
    email: string,
    data: {
      name: string;
      oldTier: string;
      newTier: string;
      expiresAt: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `Nâng cấp lên ${data.newTier} thành công! 🚀`,
      'tier-upgraded',
      data,
    );
  }

  async sendSubscriptionExpiring(
    email: string,
    data: {
      name: string;
      tier: string;
      daysLeft: number;
      expiresAt: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `Gói ${data.tier} sắp hết hạn (${data.daysLeft} ngày)`,
      'subscription-expiring',
      data,
    );
  }

  async sendSubscriptionExpired(
    email: string,
    data: {
      name: string;
      tier: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      `Gói ${data.tier} đã hết hạn`,
      'subscription-expired',
      data,
    );
  }

  async sendLicenseRevoked(
    email: string,
    data: {
      name: string;
      reason?: string;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      'Thông báo về tài khoản đối tác',
      'license-revoked',
      data,
    );
  }

  async sendPartnerWeekly(
    email: string,
    data: {
      name: string;
      tier: string;
      searchesThisWeek: number;
      pageViews: number;
      apiRequests: number;
      daysLeft?: number;
    },
  ): Promise<boolean> {
    return this.send(
      email,
      'Báo cáo tuần VunVen Partner 📊',
      'partner-weekly',
      data,
    );
  }

  async sendCustom(
    email: string,
    subject: string,
    html: string,
  ): Promise<boolean> {
    return this.send(email, subject, '__raw__', { html });
  }

  // ==========================================
  // HEALTH CHECK
  // ==========================================

  async verifyConnection(): Promise<boolean> {
    if (!this.transporter) return false;
    try {
      await this.transporter.verify();
      return true;
    } catch {
      return false;
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }
}
