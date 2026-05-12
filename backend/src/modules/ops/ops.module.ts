import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminAuditLog } from '@modules/admin/entities/admin-audit-log.entity';
import { AdminModule } from '@modules/admin/admin.module';
import { AuthModule } from '@modules/auth/auth.module';
import { UserLoginHistory } from '@modules/auth/entities/user-login-history.entity';
import { UserSession } from '@modules/auth/entities/user-session.entity';
import { CashbackTransaction } from '@modules/cashback/entities/cashback-transaction.entity';
import { ModerationReport, UserBlock } from '@modules/moderation/entities';
import { NotificationPreference } from '@modules/notifications/entities/notification-preference.entity';
import { UserNotification } from '@modules/notifications/entities/notification.entity';
import { OrderClaim } from '@modules/order-claims/entities';
import { SecurityAlert } from '@modules/security/entities/security-alert.entity';
import { SecurityEvent } from '@modules/security/entities/security-event.entity';
import { SupportTicket } from '@modules/support-tickets/entities/support-ticket.entity';
import { ClickTracking } from '@modules/tracking/entities/click-tracking.entity';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';
import { StaffPermission } from '@modules/users/entities/staff-permission.entity';
import { User } from '@modules/users/entities/user.entity';
import { WithdrawalRequest } from '@modules/withdrawal/entities/withdrawal-request.entity';
import { OpsController } from './ops.controller';
import { OpsService } from './ops.service';

@Module({
  imports: [
    AuthModule,
    AdminModule,
    TypeOrmModule.forFeature([
      User,
      UserDevice,
      UserSession,
      UserLoginHistory,
      ModerationReport,
      UserBlock,
      SupportTicket,
      CashbackTransaction,
      WithdrawalRequest,
      ClickTracking,
      OrderClaim,
      UserNotification,
      NotificationPreference,
      SecurityEvent,
      SecurityAlert,
      AdminAuditLog,
      StaffPermission,
    ]),
  ],
  controllers: [OpsController],
  providers: [OpsService],
  exports: [OpsService],
})
export class OpsModule {}
