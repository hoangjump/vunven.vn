import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ShopeeConfig } from '../entities/shopee-config.entity';
import { ShopeeAlertService } from './shopee-alert.service';
import { ShopeeConfigService } from './shopee-config.service';
import { shouldRunSchedulers } from '@common/utils/runtime-flags';

@Injectable()
export class ShopeeHealthService {
  private readonly logger = new Logger(ShopeeHealthService.name);

  constructor(
    @InjectRepository(ShopeeConfig)
    private configRepo: Repository<ShopeeConfig>,
    private alertService: ShopeeAlertService,
    private configService: ShopeeConfigService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async checkShopeeCookiesHealth(): Promise<void> {
    if (!shouldRunSchedulers()) {
      return;
    }

    try {
      const configs = await this.configRepo.find({ where: { isActive: true } });

      for (const config of configs) {
        if (!config.cookies) continue;

        const testLink = 'https://shopee.vn/';

        const response = await fetch(
          `${config.affiliateBaseUrl}/api/v3/gql?q=batchCustomLink`,
          {
            method: 'POST',
            headers: {
              Cookie: config.cookies,
              'content-type': 'application/json; charset=UTF-8',
              'user-agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            },
            body: JSON.stringify({
              operationName: 'batchGetCustomLink',
              query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode } }`,
              variables: {
                linkParams: [{ originalLink: testLink }],
                sourceCaller: 'CUSTOM_LINK_CALLER',
              },
            }),
          },
        );

        const data = await response.json();

        if (data.errors && data.errors.length > 0) {
          const error = data.errors[0];
          if (error.message === 'cookie incorrect') {
            this.logger.error(
              `[CookieCheck] Region ${config.region}: Cookie hết hạn!`,
            );
            await this.alertService.sendAdminAlert(
              'Shopee Cookies Hết Hạn',
              `Cookie đã hết hạn.\nRegion: ${config.region}\nDisplay Name: ${config.displayName}`,
              config.region,
            );
          }
        } else {
          this.logger.debug(`[CookieCheck] Region ${config.region}: Cookie OK`);
        }
      }
    } catch (error) {
      this.logger.error(`[CookieCheck] Error: ${error.message}`);
    }
  }
}
