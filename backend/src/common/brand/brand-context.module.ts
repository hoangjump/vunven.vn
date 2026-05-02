import { Global, Module } from '@nestjs/common';
import { BrandContextMiddleware } from './brand-context.middleware';
import { BrandContextService } from './brand-context.service';

@Global()
@Module({
  providers: [BrandContextService, BrandContextMiddleware],
  exports: [BrandContextService, BrandContextMiddleware],
})
export class BrandContextModule {}
