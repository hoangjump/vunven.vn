import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { PaymentController } from './payment.controller';
import { PaymentAdminController } from './payment-admin.controller';
import { PaymentService } from './payment.service';
import { PaymentRecord } from './entities/payment-record.entity';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { PartnerModule } from '@modules/partner/partner.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentRecord]),
    ConfigModule,
    forwardRef(() => PartnerModule),
  ],
  controllers: [PaymentController, PaymentAdminController],
  providers: [PaymentService, JwtAuthGuard],
  exports: [PaymentService],
})
export class PaymentModule {}
