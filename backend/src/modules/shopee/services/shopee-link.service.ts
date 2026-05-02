import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ShopeeConfig } from '../entities/shopee-config.entity';
import { ShopeeAlertService } from './shopee-alert.service';

@Injectable()
export class ShopeeLinkService {
  private readonly logger = new Logger(ShopeeLinkService.name);

  constructor(
    @InjectRepository(ShopeeConfig)
    private configRepo: Repository<ShopeeConfig>,
    private alertService: ShopeeAlertService,
  ) {}

  // ===== Generate Affiliate Link =====
  async generateAffiliateLink(
    region: string,
    originalLink: string,
    userRefCode: string,
    platformName: string = 'VunVen',
    subId3?: string,
  ): Promise<{
    success: boolean;
    shortLink?: string;
    longLink?: string;
    message: string;
  }> {
    try {
      const config = await this.configRepo.findOne({
        where: { region, isActive: true },
      });

      if (!config) {
        return {
          success: false,
          message: `Không tìm thấy cấu hình Shopee cho region: ${region}`,
        };
      }

      if (!config.cookies) {
        return {
          success: false,
          message: 'Chưa cấu hình cookies cho Shopee. Vui lòng liên hệ admin.',
        };
      }

      const cookies = config.cookies;

      this.logger.log(`Calling Shopee API with link: ${originalLink}`);
      this.logger.log(`Cookies length: ${cookies.length}`);

      const response = await fetch(
        `${config.affiliateBaseUrl}/api/v3/gql?q=batchCustomLink`,
        {
          method: 'POST',
          headers: {
            Cookie: cookies,
            'content-type': 'application/json; charset=UTF-8',
            'user-agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.0.0',
          },
          body: JSON.stringify({
            operationName: 'batchGetCustomLink',
            query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode } }`,
            variables: {
              linkParams: [
                {
                  originalLink: originalLink,
                  advancedLinkParams: {
                    subId1: platformName,
                    subId2: userRefCode,
                    ...(subId3 && { subId3 }),
                  },
                },
              ],
              sourceCaller: 'CUSTOM_LINK_CALLER',
            },
          }),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Shopee API error: ${response.status} ${response.statusText}`,
        );
        this.logger.error(`Response body: ${errorText.substring(0, 500)}`);
        return {
          success: false,
          message: `Shopee API lỗi: ${response.status}`,
        };
      }

      const data = await response.json();

      this.logger.debug(`Shopee API response: ${JSON.stringify(data)}`);

      if (data.errors && data.errors.length > 0) {
        const error = data.errors[0];
        const errorCode = error.extensions?.code;
        const errorMessage = error.message;

        this.logger.error(
          `Shopee GraphQL error: ${errorMessage} (code: ${errorCode})`,
        );

        if (errorMessage === 'cookie incorrect') {
          await this.alertService.sendAdminAlert(
            'Shopee Cookies Hết Hạn',
            `Cookie đã hết hạn hoặc không hợp lệ.\nError: ${errorMessage}\nCode: ${errorCode}`,
            config.region,
          );
        }

        return {
          success: false,
          message: errorMessage,
        };
      }

      if (data.data?.batchCustomLink?.[0]) {
        const result = data.data.batchCustomLink[0];

        if (result.failCode === 0) {
          this.logger.log(
            `Generated affiliate link for ${userRefCode}: ${result.shortLink}`,
          );
          return {
            success: true,
            shortLink: result.shortLink,
            longLink: result.longLink,
            message: 'Tạo link thành công!',
          };
        } else {
          this.logger.warn(
            `Shopee failCode ${result.failCode} for link: ${originalLink}`,
          );
          this.logger.warn(`SubId1: ${platformName}, SubId2: ${userRefCode}`);

          const failMessages: Record<number, string> = {
            1: 'Link không hợp lệ',
            2: 'Link đã hết hạn',
            3: 'Tham số không hợp lệ (subId)',
            4: 'Quá nhiều request, thử lại sau',
            5: 'Lỗi xác thực, cookies có thể hết hạn',
          };

          return {
            success: false,
            message:
              failMessages[result.failCode] ||
              `Shopee lỗi: failCode ${result.failCode}`,
          };
        }
      }

      return {
        success: false,
        message: 'Không nhận được response từ Shopee',
      };
    } catch (error) {
      this.logger.error(`Generate affiliate link error: ${error.message}`);
      return {
        success: false,
        message: `Lỗi: ${error.message}`,
      };
    }
  }

  async generateAffiliateLinkForFacebook(
    region: string,
    originalLink: string,
    subId1: string = 'VunVenFacebook',
  ): Promise<{
    success: boolean;
    shortLink?: string;
    longLink?: string;
    message: string;
  }> {
    try {
      const config = await this.configRepo.findOne({
        where: { region, isActive: true },
      });

      if (!config) {
        return {
          success: false,
          message: `Không tìm thấy cấu hình Shopee cho region: ${region}`,
        };
      }

      if (!config.cookies) {
        return {
          success: false,
          message: 'Chưa cấu hình cookies cho Shopee.',
        };
      }

      const cookies = config.cookies;

      let cleanedLink = this.cleanShopeeUrl(originalLink);
      let prevLink = '';
      while (prevLink !== cleanedLink) {
        prevLink = cleanedLink;
        try {
          cleanedLink = decodeURIComponent(cleanedLink);
        } catch {
          break;
        }
      }

      this.logger.log(`[Facebook] Generating link for: ${cleanedLink}`);

      const requestBody = {
        operationName: 'batchGetCustomLink',
        query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode } }`,
        variables: {
          linkParams: [
            {
              originalLink: cleanedLink,
              advancedLinkParams: {
                subId1: subId1,
                subId2: 'FB0000',
              },
            },
          ],
          sourceCaller: 'CUSTOM_LINK_CALLER',
        },
      };

      this.logger.debug(
        `[Facebook] Request body: ${JSON.stringify(requestBody)}`,
      );
      this.logger.debug(
        `[Facebook] API URL: ${config.affiliateBaseUrl}/api/v3/gql?q=batchCustomLink`,
      );

      const response = await fetch(
        `${config.affiliateBaseUrl}/api/v3/gql?q=batchCustomLink`,
        {
          method: 'POST',
          headers: {
            Cookie: cookies,
            'content-type': 'application/json; charset=UTF-8',
            'user-agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.0.0',
          },
          body: JSON.stringify(requestBody),
        },
      );

      if (!response.ok) {
        const errorText = await response
          .text()
          .catch(() => 'Unable to get response text');
        this.logger.error(
          `[Facebook] Shopee API HTTP ${response.status}: ${errorText.substring(0, 500)}`,
        );
        return {
          success: false,
          message: `Shopee API lỗi: ${response.status}`,
        };
      }

      const data = await response.json();

      this.logger.debug(
        `[Facebook] Full Shopee response: ${JSON.stringify(data)}`,
      );

      if (data.errors && data.errors.length > 0) {
        const error = data.errors[0];
        this.logger.error(`[Facebook] Shopee GraphQL error: ${error.message}`);
        return {
          success: false,
          message: error.message,
        };
      }

      if (data.data?.batchCustomLink?.[0]) {
        const result = data.data.batchCustomLink[0];

        if (result.failCode === 0) {
          this.logger.log(`[Facebook] Generated link: ${result.shortLink}`);
          return {
            success: true,
            shortLink: result.shortLink,
            longLink: result.longLink,
            message: 'Tạo link thành công!',
          };
        } else {
          return {
            success: false,
            message: `Shopee lỗi: failCode ${result.failCode}`,
          };
        }
      }

      return {
        success: false,
        message: 'Không nhận được response từ Shopee',
      };
    } catch (error) {
      this.logger.error(`[Facebook] Generate link error: ${error.message}`);
      return {
        success: false,
        message: `Lỗi: ${error.message}`,
      };
    }
  }

  async generateAffiliateLinksBatch(
    region: string,
    links: string[],
    userRefCode: string,
    platformName: string = 'VunVen',
  ): Promise<{
    success: boolean;
    results: { originalLink: string; shortLink?: string; error?: string }[];
    message: string;
  }> {
    try {
      const config = await this.configRepo.findOne({
        where: { region, isActive: true },
      });

      if (!config || !config.cookies) {
        return {
          success: false,
          results: [],
          message: 'Chưa cấu hình Shopee cookies',
        };
      }

      const cookies = config.cookies;

      const linkParams = links.map((link) => ({
        originalLink: link,
        advancedLinkParams: {
          subId1: platformName,
          subId2: userRefCode,
        },
      }));

      const response = await fetch(
        `${config.affiliateBaseUrl}/api/v3/gql?q=batchCustomLink`,
        {
          method: 'POST',
          headers: {
            Cookie: cookies,
            'content-type': 'application/json; charset=UTF-8',
            'user-agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/144.0.0.0 Safari/537.36 Edg/144.0.0.0',
          },
          body: JSON.stringify({
            operationName: 'batchGetCustomLink',
            query: `query batchGetCustomLink($linkParams: [CustomLinkParam!], $sourceCaller: SourceCaller){ batchCustomLink(linkParams: $linkParams, sourceCaller: $sourceCaller){ shortLink longLink failCode } }`,
            variables: {
              linkParams,
              sourceCaller: 'CUSTOM_LINK_CALLER',
            },
          }),
        },
      );

      const data = await response.json();

      if (data.errors && data.errors.length > 0) {
        const error = data.errors[0];
        const errorCode = error.extensions?.code;
        const errorMessage = error.message;

        this.logger.error(
          `Shopee GraphQL error (batch): ${errorMessage} (code: ${errorCode})`,
        );

        if (errorMessage === 'cookie incorrect') {
          await this.alertService.sendAdminAlert(
            'Shopee Cookies Hết Hạn',
            `Cookie đã hết hạn hoặc không hợp lệ.\nError: ${errorMessage}\nCode: ${errorCode}`,
            config.region,
          );
        }

        return {
          success: false,
          results: [],
          message: errorMessage,
        };
      }

      const batchResults = data.data?.batchCustomLink || [];

      const results = links.map((originalLink, index) => {
        const result = batchResults[index];
        if (result?.failCode === 0) {
          return { originalLink, shortLink: result.shortLink };
        } else {
          return {
            originalLink,
            error: `failCode: ${result?.failCode || 'unknown'}`,
          };
        }
      });

      return {
        success: true,
        results,
        message: `Đã xử lý ${links.length} links`,
      };
    } catch (error) {
      return {
        success: false,
        results: [],
        message: error.message,
      };
    }
  }

  cleanShopeeUrl(url: string): string {
    try {
      const urlObj = new URL(url);

      const paramsToRemove = [
        'mmp_pid',
        'uls_trackid',
        'utm_campaign',
        'utm_content',
        'utm_medium',
        'utm_source',
        'utm_term',
        'af_siteid',
        'af_sub_siteid',
        'af_click_lookback',
        'af_viewthrough_lookback',
        'c',
        'pid',
        'is_from_login',
        'af_reengagement_window',
        'is_retargeting',
        'deep_link_value',
        'af_web_dp',
        'sp_atk',
        'xptdk',
        'smtt',
        'publish_id',
        'source',
        'extraParams',
        'ref',
      ];

      paramsToRemove.forEach((param) => {
        urlObj.searchParams.delete(param);
      });

      if (urlObj.searchParams.toString().length > 100) {
        return `${urlObj.origin}${urlObj.pathname}`;
      }

      return urlObj.toString();
    } catch (error) {
      this.logger.warn(`[CleanUrl] Failed to parse URL: ${url}`);
      return url;
    }
  }
}
