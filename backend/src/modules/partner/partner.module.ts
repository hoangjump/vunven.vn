import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheModule } from '@common/services/cache.module';

// Entities
import {
  PartnerProfile,
  PartnerSubscription,
  PartnerLandingPage,
  PartnerApiUsage,
  PartnerCreative,
  PartnerExtensionPlan,
  PartnerLicenseKey,
  PartnerExtensionLog,
} from './entities';
import {
  PartnerVoucher,
  PartnerVoucherUsage,
} from './entities/partner-voucher.entity';

// Controllers
import { PartnerController } from './partner.controller';
import { PartnerAdminController } from './partner-admin.controller';
import { PartnerApiController } from './partner-api.controller';
import { PartnerPublicController } from './partner-public.controller';
import { PartnerExtensionController } from './partner-extension.controller';
import { PartnerLicenseAdminController } from './partner-license-admin.controller';

// Services
import { PartnerService } from './partner.service';
import { PartnerSubscriptionService } from './partner-subscription.service';
import { PartnerLandingService } from './partner-landing.service';
import { PartnerAnalyticsService } from './partner-analytics.service';
import { PartnerLicenseService } from './partner-license.service';

// Guards
import { PartnerGuard, PartnerTierGuard, PartnerApiKeyGuard } from './guards';

// Payment Module (circular dependency)
import { PaymentModule } from '@modules/payment/payment.module';
import { GsheetsModule } from '@modules/gsheets/gsheets.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PartnerProfile,
      PartnerSubscription,
      PartnerLandingPage,
      PartnerApiUsage,
      PartnerCreative,
      PartnerVoucher,
      PartnerVoucherUsage,
      PartnerExtensionPlan,
      PartnerLicenseKey,
      PartnerExtensionLog,
    ]),
    CacheModule,
    forwardRef(() => PaymentModule),
    GsheetsModule,
  ],
  controllers: [
    PartnerController,
    PartnerAdminController,
    PartnerApiController,
    PartnerPublicController,
    PartnerExtensionController,
    PartnerLicenseAdminController,
  ],
  providers: [
    PartnerService,
    PartnerSubscriptionService,
    PartnerLandingService,
    PartnerAnalyticsService,
    PartnerLicenseService,
    PartnerGuard,
    PartnerTierGuard,
    PartnerApiKeyGuard,
  ],
  exports: [PartnerService, PartnerSubscriptionService, PartnerLicenseService],
})
export class PartnerModule {}
