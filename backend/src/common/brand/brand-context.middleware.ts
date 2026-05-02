import { Injectable, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { APP_BRAND_HEADER, normalizeAppBrand } from './app-brand';
import { BrandContextService } from './brand-context.service';

@Injectable()
export class BrandContextMiddleware implements NestMiddleware {
  constructor(private readonly brandContext: BrandContextService) {}

  use(req: Request, _res: Response, next: NextFunction): void {
    const brandId = normalizeAppBrand(req.header(APP_BRAND_HEADER));
    const sourceApp = String(req.header('x-source-app') || brandId)
      .trim()
      .toLowerCase();

    this.brandContext.run(
      {
        brandId,
        sourceApp: sourceApp || brandId,
      },
      next,
    );
  }
}
