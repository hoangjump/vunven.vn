import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import {
  AppBrandId,
  DEFAULT_APP_BRAND,
  appBrandDisplayName,
  appBrandPointUnit,
  normalizeAppBrand,
} from './app-brand';

export interface BrandContext {
  brandId: AppBrandId;
  sourceApp: string;
}

@Injectable()
export class BrandContextService {
  private readonly storage = new AsyncLocalStorage<BrandContext>();

  run<T>(context: Partial<BrandContext>, callback: () => T): T {
    const brandId = normalizeAppBrand(context.brandId);
    return this.storage.run(
      {
        brandId,
        sourceApp: context.sourceApp || brandId,
      },
      callback,
    );
  }

  runForBrand<T>(
    brandId: string | null | undefined,
    sourceApp: string | null | undefined,
    callback: () => T,
  ): T {
    const normalizedBrand = normalizeAppBrand(brandId);
    return this.run(
      {
        brandId: normalizedBrand,
        sourceApp: sourceApp || normalizedBrand,
      },
      callback,
    );
  }

  get current(): BrandContext {
    return (
      this.storage.getStore() || {
        brandId: DEFAULT_APP_BRAND,
        sourceApp: DEFAULT_APP_BRAND,
      }
    );
  }

  get brandId(): AppBrandId {
    return this.current.brandId;
  }

  get sourceApp(): string {
    return this.current.sourceApp;
  }

  get displayName(): string {
    return appBrandDisplayName(this.brandId);
  }

  get pointUnit(): string {
    return appBrandPointUnit(this.brandId);
  }
}
