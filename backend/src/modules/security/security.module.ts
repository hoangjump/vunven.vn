import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecurityController } from './security.controller';
import { SecurityService } from './security.service';
import { SecurityEvent } from './entities/security-event.entity';
import { IpWhitelist } from './entities/ip-whitelist.entity';
import { IpBlacklist } from './entities/ip-blacklist.entity';
import { SecurityAlert } from './entities/security-alert.entity';
import { ApprovalWorkflow } from './entities/approval-workflow.entity';
import { User } from '@modules/users/entities/user.entity';
import { UserLoginHistory } from '@modules/auth/entities/user-login-history.entity';
import { AdminAuditLog } from '@modules/admin/entities/admin-audit-log.entity';
import { MfaGuard } from './guards/mfa.guard';
import { IpWhitelistGuard } from './guards/ip-whitelist.guard';
import { ApprovalGuard } from './guards/approval.guard';
import { EcosystemAccessGuard } from './guards/ecosystem-access.guard';
import { AuditInterceptor } from './interceptors/audit.interceptor';
import { SecurityInterceptor } from './interceptors/security.interceptor';
import { AlertTelegramService } from './services/alert-telegram.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SecurityEvent,
      IpWhitelist,
      IpBlacklist,
      SecurityAlert,
      ApprovalWorkflow,
      UserLoginHistory,
      AdminAuditLog,
      User, // Import User for relations in SecurityEvent
    ]),
  ],
  controllers: [SecurityController],
  providers: [
    SecurityService,
    MfaGuard,
    IpWhitelistGuard,
    ApprovalGuard,
    EcosystemAccessGuard,
    AuditInterceptor,
    SecurityInterceptor,
    AlertTelegramService,
  ],
  exports: [
    SecurityService,
    MfaGuard,
    IpWhitelistGuard,
    ApprovalGuard,
    EcosystemAccessGuard,
    AuditInterceptor,
    SecurityInterceptor,
    AlertTelegramService,
  ],
})
export class SecurityModule {}
