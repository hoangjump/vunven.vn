import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service';

/**
 * Global Cache Module — provides CacheService everywhere
 *
 * Uses the existing RedisModule connection from AppModule.
 * Just import CacheModule in AppModule and CacheService is available
 * in ALL modules without additional imports.
 */
@Global()
@Module({
  providers: [CacheService],
  exports: [CacheService],
})
export class CacheModule {}
