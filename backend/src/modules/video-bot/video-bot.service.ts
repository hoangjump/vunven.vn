import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Video Bot Service
 * Telegram Bot #5 — Video Downloader (Shopee & TikTok)
 *
 * Commands:
 *   /start - Giới thiệu bot
 *   /help  - Hướng dẫn sử dụng
 *   /d <link(s)> - Tải video
 *   /stats - Thống kê (admin)
 *
 * Supported platforms:
 *   - Shopee Video (video.shopee.vn, shp.ee)
 *   - TikTok Video (tiktok.com, vm.tiktok.com, vt.tiktok.com)
 */
@Injectable()
export class VideoBotService implements OnModuleInit {
  private readonly logger = new Logger(VideoBotService.name);
  private botToken: string;
  private adminChatIds: string[] = [];

  // Stats tracking (in-memory, resets on restart)
  private stats = {
    totalDownloads: 0,
    shopeeDownloads: 0,
    tiktokDownloads: 0,
    errors: 0,
    startedAt: new Date(),
  };

  // Max file size for Telegram (50MB)
  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    this.botToken = this.configService.get<string>('VIDEO_BOT_TOKEN', '');
    const adminIds = this.configService.get<string>('VIDEO_BOT_ADMIN_IDS', '');
    if (adminIds) {
      this.adminChatIds = adminIds.split(',').map((id) => id.trim());
    }

    if (!this.botToken) {
      this.logger.warn('VIDEO_BOT_TOKEN not configured — Video Bot disabled');
    } else {
      this.logger.log('Video Bot initialized');
    }
  }

  // ============================================================
  // Webhook Processing
  // ============================================================

  async processWebhook(update: unknown): Promise<void> {
    if (!this.botToken) return;

    try {
      const data = update as Record<string, unknown>;
      const message = data.message as Record<string, unknown>;
      if (!message) return;

      await this.handleMessage(message);
    } catch (error) {
      this.logger.error('Error processing Video Bot webhook:', error);
      this.stats.errors++;
    }
  }

  private async handleMessage(message: Record<string, unknown>): Promise<void> {
    const chat = message.chat as Record<string, unknown>;
    const chatId = String(chat?.id);
    const chatType = chat?.type as string;
    const text = (message.text as string)?.trim();

    if (!text) return;

    // Only work in groups — ignore private messages
    if (chatType === 'private') {
      // Only respond to /start in private to explain
      if (text === '/start' || text.startsWith('/start ')) {
        await this.sendText(
          chatId,
          '👋 Bot này chỉ hoạt động trong <b>nhóm (group)</b>.\n\nThêm bot vào nhóm để sử dụng!',
          'HTML',
        );
      }
      return;
    }

    // Strip @bot_username from commands in groups (e.g. /d@convert_vunven_bot)
    const cleanText = text.replace(/@\w+/g, '');

    // Command routing
    if (cleanText === '/start' || cleanText.startsWith('/start ')) {
      await this.handleStart(chatId);
    } else if (cleanText === '/help' || cleanText.startsWith('/help ')) {
      await this.handleHelp(chatId);
    } else if (cleanText.startsWith('/d ') || cleanText.startsWith('/d\n')) {
      await this.handleDownload(chatId, cleanText.slice(2).trim(), message);
    } else if (cleanText === '/stats') {
      await this.handleStats(chatId);
    } else if (this.containsVideoUrl(text)) {
      // Auto-detect video links without /d command
      await this.handleDownload(chatId, text, message);
    }
  }

  // ============================================================
  // Command Handlers
  // ============================================================

  private async handleStart(chatId: string): Promise<void> {
    const text = `🎬 <b>Vun Vén Video Downloader</b>

Tải video từ Shopee và TikTok nhanh chóng, không watermark!

<b>Cách sử dụng:</b>
• Gửi link video Shopee/TikTok trực tiếp
• Hoặc dùng lệnh: /d &lt;link&gt;

<b>Hỗ trợ:</b>
🛒 Shopee Video (video.shopee.vn, shp.ee)
🎵 TikTok (tiktok.com, vm.tiktok.com)

Gửi link để bắt đầu! 👇`;

    await this.sendText(chatId, text, 'HTML');
  }

  private async handleHelp(chatId: string): Promise<void> {
    const text = `📖 <b>Hướng dẫn sử dụng</b>

<b>Lệnh:</b>
/d &lt;link&gt; — Tải video từ link
/start — Giới thiệu bot
/help — Hướng dẫn này

<b>Ví dụ:</b>
<code>/d https://video.shopee.vn/...</code>
<code>/d https://vt.tiktok.com/ZS6xyz/</code>

<b>Mẹo:</b>
• Gửi link trực tiếp (không cần /d) cũng được!
• Hỗ trợ nhiều link cùng lúc (mỗi link 1 dòng)
• Link rút gọn (shp.ee, vm.tiktok.com) đều OK

<b>Giới hạn:</b>
• File ≤ 50MB: gửi video trực tiếp
• File &gt; 50MB: gửi link tải`;

    await this.sendText(chatId, text, 'HTML');
  }

  private async handleStats(chatId: string): Promise<void> {
    // Only allow admin
    if (!this.adminChatIds.includes(chatId)) {
      await this.sendText(chatId, '⛔ Bạn không có quyền xem thống kê.');
      return;
    }

    const uptime = this.getUptime();
    const text = `📊 <b>Video Bot Stats</b>

📥 Tổng tải: <b>${this.stats.totalDownloads}</b>
🛒 Shopee: <b>${this.stats.shopeeDownloads}</b>
🎵 TikTok: <b>${this.stats.tiktokDownloads}</b>
❌ Lỗi: <b>${this.stats.errors}</b>
⏱ Uptime: <b>${uptime}</b>`;

    await this.sendText(chatId, text, 'HTML');
  }

  private async handleDownload(
    chatId: string,
    text: string,
    message: Record<string, unknown>,
  ): Promise<void> {
    // Extract all URLs from text
    const urls = this.extractUrls(text);

    if (urls.length === 0) {
      await this.sendText(
        chatId,
        '❌ Không tìm thấy link hợp lệ. Gửi link Shopee hoặc TikTok video.',
      );
      return;
    }

    for (const url of urls) {
      try {
        if (this.isShopeeUrl(url)) {
          await this.downloadShopeeVideo(chatId, url);
        } else if (this.isTikTokUrl(url)) {
          await this.downloadTikTokVideo(chatId, url);
        } else {
          await this.sendText(chatId, `⚠️ Link không được hỗ trợ: ${url}`);
        }
      } catch (error) {
        const errMsg = error instanceof Error ? error.message : String(error);
        this.logger.error(
          `Error downloading video from ${url}: ${errMsg}`,
          error instanceof Error ? error.stack : '',
        );
        this.stats.errors++;
        await this.sendText(
          chatId,
          `❌ Lỗi khi tải video:\n${url}\n\n💡 Chi tiết: ${errMsg}`,
        );
      }
    }
  }

  // ============================================================
  // Shopee Video Download
  // ============================================================

  private async downloadShopeeVideo(
    chatId: string,
    url: string,
  ): Promise<void> {
    await this.sendText(chatId, '🔄 Đang xử lý video Shopee...');

    // Resolve short URL if needed
    const resolvedUrl = await this.resolveShortUrl(url);
    this.logger.debug(`Shopee resolved URL: ${resolvedUrl}`);

    // Fetch page HTML
    const html = await this.fetchUrl(resolvedUrl);

    // Extract __NEXT_DATA__ JSON
    const nextDataMatch = html.match(
      /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/,
    );
    if (!nextDataMatch) {
      throw new Error('Không tìm thấy dữ liệu video trên trang Shopee');
    }

    let nextData: Record<string, unknown>;
    try {
      nextData = JSON.parse(nextDataMatch[1]);
    } catch {
      throw new Error('Không thể parse dữ liệu trang Shopee');
    }

    // Navigate to video URL: props.pageProps.mediaInfo.video.watermarkVideoUrl
    const props = nextData.props as Record<string, unknown>;
    const pageProps = props?.pageProps as Record<string, unknown>;
    const mediaInfo = pageProps?.mediaInfo as Record<string, unknown>;
    const video = mediaInfo?.video as Record<string, unknown>;
    const watermarkVideoUrl = video?.watermarkVideoUrl as string;

    if (!watermarkVideoUrl) {
      throw new Error('Không tìm thấy URL video trong dữ liệu Shopee');
    }

    this.logger.log(`Shopee watermark URL: ${watermarkVideoUrl}`);

    // Transform URL to get clean video (no watermark)
    // Try multiple URL variants with fallback:
    // 1. down-ws-vn + strip suffix (.数字.数字.mp4 → .mp4)
    // 2. down-ws-vn + keep original filename
    // 3. Original URL (watermark, but guaranteed to work)
    const wsBase = watermarkVideoUrl.replace(/down-[a-z]+-vn/g, 'down-ws-vn');
    const wsStripped = wsBase.replace(/\.\d+\.\d+\.mp4$/, '.mp4');

    const candidates = [
      wsStripped, // Best: no watermark + clean filename
      wsBase, // Good: no watermark + original filename
      watermarkVideoUrl, // Fallback: original with watermark
    ];

    // Remove duplicates (wsStripped might equal wsBase if no suffix to strip)
    const uniqueCandidates = [...new Set(candidates)];

    let workingUrl: string | null = null;
    for (const candidate of uniqueCandidates) {
      this.logger.log(`Trying Shopee URL: ${candidate}`);
      const isValid = await this.checkUrlExists(candidate);
      if (isValid) {
        workingUrl = candidate;
        break;
      }
    }

    if (!workingUrl) {
      throw new Error('Không thể tải video — tất cả URL đều không khả dụng');
    }

    this.logger.log(`Shopee working URL: ${workingUrl}`);

    // Download and send
    await this.downloadAndSendVideo(chatId, workingUrl, '🛒 Video Shopee');
    this.stats.shopeeDownloads++;
    this.stats.totalDownloads++;
  }

  // ============================================================
  // TikTok Video Download
  // ============================================================

  private async downloadTikTokVideo(
    chatId: string,
    url: string,
  ): Promise<void> {
    await this.sendText(chatId, '🔄 Đang xử lý video TikTok...');

    // Resolve short URL if needed
    const resolvedUrl = await this.resolveShortUrl(url);
    this.logger.debug(`TikTok resolved URL: ${resolvedUrl}`);

    // Call tikwm.com API
    const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(resolvedUrl)}`;
    const responseText = await this.fetchUrl(apiUrl);

    let response: Record<string, unknown>;
    try {
      response = JSON.parse(responseText);
    } catch {
      throw new Error('Không thể parse response từ TikTok API');
    }

    if (response.code !== 0) {
      throw new Error(`TikTok API error: ${response.msg || 'Unknown error'}`);
    }

    const data = response.data as Record<string, unknown>;
    if (!data) {
      throw new Error('Không tìm thấy dữ liệu video TikTok');
    }

    // Priority: hdplay > play > wmplay
    const videoUrl =
      (data.hdplay as string) ||
      (data.play as string) ||
      (data.wmplay as string);
    if (!videoUrl) {
      throw new Error('Không tìm thấy URL video TikTok');
    }

    // Ensure full URL (tikwm sometimes returns relative paths)
    const fullVideoUrl = videoUrl.startsWith('http')
      ? videoUrl
      : `https://www.tikwm.com${videoUrl}`;

    this.logger.debug(`TikTok video URL: ${fullVideoUrl}`);

    // Download and send
    await this.downloadAndSendVideo(chatId, fullVideoUrl, '🎵 Video TikTok');
    this.stats.tiktokDownloads++;
    this.stats.totalDownloads++;
  }

  // ============================================================
  // Download & Send Video
  // ============================================================

  private async downloadAndSendVideo(
    chatId: string,
    videoUrl: string,
    caption: string,
  ): Promise<void> {
    const tmpDir = '/tmp/video-bot';
    if (!fs.existsSync(tmpDir)) {
      fs.mkdirSync(tmpDir, { recursive: true });
    }

    const filename = `video_${Date.now()}_${Math.random().toString(36).substring(7)}.mp4`;
    const filePath = path.join(tmpDir, filename);

    try {
      // Download file
      await this.downloadFile(videoUrl, filePath);

      // Check file size
      const stats = fs.statSync(filePath);

      if (stats.size > this.MAX_FILE_SIZE) {
        // Too large — send link instead
        await this.sendText(
          chatId,
          `${caption}\n\n⚠️ File quá lớn (${(stats.size / 1024 / 1024).toFixed(1)}MB > 50MB)\n\n🔗 Link tải:\n${videoUrl}`,
        );
      } else if (stats.size === 0) {
        throw new Error('Downloaded file is empty');
      } else {
        // Send video via Telegram
        await this.sendVideo(chatId, filePath, caption);
      }
    } finally {
      // Cleanup
      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (e) {
        this.logger.warn(`Failed to cleanup temp file: ${filePath}`, e);
      }
    }
  }

  private downloadFile(url: string, destPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const fileStream = fs.createWriteStream(destPath);
      const protocol = url.startsWith('https') ? https : http;

      const request = protocol.get(
        url,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          },
          timeout: 60000,
        },
        (response) => {
          // Handle redirects
          if (
            response.statusCode &&
            response.statusCode >= 300 &&
            response.statusCode < 400 &&
            response.headers.location
          ) {
            fileStream.close();
            fs.unlinkSync(destPath);
            this.downloadFile(response.headers.location, destPath)
              .then(resolve)
              .catch(reject);
            return;
          }

          if (response.statusCode !== 200) {
            fileStream.close();
            reject(
              new Error(`Download failed with status ${response.statusCode}`),
            );
            return;
          }

          response.pipe(fileStream);
          fileStream.on('finish', () => {
            fileStream.close();
            resolve();
          });
          fileStream.on('error', (err) => {
            fs.unlinkSync(destPath);
            reject(err);
          });
        },
      );

      request.on('error', (err) => {
        fileStream.close();
        try {
          fs.unlinkSync(destPath);
        } catch {
          /* ignore */
        }
        reject(err);
      });

      request.on('timeout', () => {
        request.destroy();
        reject(new Error('Download timeout'));
      });
    });
  }

  // ============================================================
  // URL Utilities
  // ============================================================

  private extractUrls(text: string): string[] {
    const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
    const allUrls = text.match(urlRegex) || [];

    // Filter only supported video URLs
    return allUrls.filter(
      (url) => this.isShopeeUrl(url) || this.isTikTokUrl(url),
    );
  }

  private isShopeeUrl(url: string): boolean {
    return /(?:video\.shopee\.vn|sv\.shopee\.vn|shp\.ee)/i.test(url);
  }

  private isTikTokUrl(url: string): boolean {
    return /(?:tiktok\.com|vm\.tiktok\.com|vt\.tiktok\.com)/i.test(url);
  }

  private containsVideoUrl(text: string): boolean {
    return this.isShopeeUrl(text) || this.isTikTokUrl(text);
  }

  /**
   * Resolve short URLs (shp.ee, vm.tiktok.com, vt.tiktok.com)
   * Follows redirects to get the final URL
   */
  private async resolveShortUrl(url: string): Promise<string> {
    const shortDomains = [
      'shp.ee',
      'vn.shp.ee',
      'vm.tiktok.com',
      'vt.tiktok.com',
    ];
    const isShort = shortDomains.some((domain) => url.includes(domain));
    if (!isShort) return url;

    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https') ? https : http;

      const request = protocol.get(
        url,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
          timeout: 10000,
        },
        (response) => {
          if (
            response.statusCode &&
            response.statusCode >= 300 &&
            response.statusCode < 400 &&
            response.headers.location
          ) {
            const location = response.headers.location;
            // Recursively resolve if still a short URL
            if (shortDomains.some((d) => location.includes(d))) {
              this.resolveShortUrl(location).then(resolve).catch(reject);
            } else {
              resolve(location);
            }
          } else {
            // No redirect, return original
            resolve(url);
          }
          response.resume(); // Consume response
        },
      );

      request.on('error', () => resolve(url)); // Fallback to original URL
      request.on('timeout', () => {
        request.destroy();
        resolve(url);
      });
    });
  }

  /**
   * Fetch URL content as string
   */
  private fetchUrl(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const protocol = url.startsWith('https') ? https : http;

      const request = protocol.get(
        url,
        {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            Accept:
              'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
          },
          timeout: 15000,
        },
        (response) => {
          // Handle redirects
          if (
            response.statusCode &&
            response.statusCode >= 300 &&
            response.statusCode < 400 &&
            response.headers.location
          ) {
            this.fetchUrl(response.headers.location)
              .then(resolve)
              .catch(reject);
            return;
          }

          if (response.statusCode !== 200) {
            reject(new Error(`HTTP ${response.statusCode} fetching ${url}`));
            return;
          }

          let data = '';
          response.on('data', (chunk: Buffer) => {
            data += chunk.toString();
          });
          response.on('end', () => resolve(data));
          response.on('error', reject);
        },
      );

      request.on('error', reject);
      request.on('timeout', () => {
        request.destroy();
        reject(new Error('Request timeout'));
      });
    });
  }

  // ============================================================
  // Telegram API Helpers
  // ============================================================

  async getWebhookInfo(): Promise<unknown> {
    return this.callApi('getWebhookInfo');
  }

  async setWebhook(url: string): Promise<unknown> {
    return this.callApi('setWebhook', { url });
  }

  private async sendText(
    chatId: string,
    text: string,
    parseMode?: string,
  ): Promise<void> {
    try {
      const params: Record<string, unknown> = {
        chat_id: chatId,
        text,
      };
      if (parseMode) {
        params.parse_mode = parseMode;
      }
      await this.callApi('sendMessage', params);
    } catch (error) {
      this.logger.error(`Failed to send text to ${chatId}:`, error);
    }
  }

  private async sendVideo(
    chatId: string,
    filePath: string,
    caption: string,
  ): Promise<void> {
    const url = `https://api.telegram.org/bot${this.botToken}/sendVideo`;

    return new Promise((resolve, reject) => {
      const boundary = `----FormBoundary${Date.now()}`;
      const fileStream = fs.readFileSync(filePath);
      const filename = path.basename(filePath);

      // Build multipart form data
      let body = '';
      body += `--${boundary}\r\n`;
      body += `Content-Disposition: form-data; name="chat_id"\r\n\r\n${chatId}\r\n`;
      body += `--${boundary}\r\n`;
      body += `Content-Disposition: form-data; name="caption"\r\n\r\n${caption}\r\n`;
      body += `--${boundary}\r\n`;
      body += `Content-Disposition: form-data; name="supports_streaming"\r\n\r\ntrue\r\n`;

      const headerBuffer = Buffer.from(
        body +
          `--${boundary}\r\n` +
          `Content-Disposition: form-data; name="video"; filename="${filename}"\r\n` +
          `Content-Type: video/mp4\r\n\r\n`,
      );
      const footerBuffer = Buffer.from(`\r\n--${boundary}--\r\n`);
      const multipartBody = Buffer.concat([
        headerBuffer,
        fileStream,
        footerBuffer,
      ]);

      const urlObj = new URL(url);
      const options: https.RequestOptions = {
        hostname: urlObj.hostname,
        path: urlObj.pathname,
        method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': multipartBody.length,
        },
        timeout: 120000, // 2 min for large uploads
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk: Buffer) => {
          data += chunk.toString();
        });
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            if (result.ok) {
              resolve();
            } else {
              this.logger.error('Telegram sendVideo error:', result);
              reject(new Error(result.description || 'sendVideo failed'));
            }
          } catch {
            reject(new Error('Failed to parse Telegram response'));
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Upload timeout'));
      });

      req.write(multipartBody);
      req.end();
    });
  }

  private async callApi(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<unknown> {
    const url = `https://api.telegram.org/bot${this.botToken}/${method}`;

    return new Promise((resolve, reject) => {
      const postData = params ? JSON.stringify(params) : '';
      const urlObj = new URL(url);

      const options: https.RequestOptions = {
        hostname: urlObj.hostname,
        path: urlObj.pathname,
        method: params ? 'POST' : 'GET',
        headers: params
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(postData),
            }
          : {},
        timeout: 10000,
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk: Buffer) => {
          data += chunk.toString();
        });
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            if (result.ok) {
              resolve(result.result);
            } else {
              this.logger.error(`Telegram API ${method} error:`, result);
              reject(new Error(result.description || `${method} failed`));
            }
          } catch {
            reject(new Error('Failed to parse Telegram response'));
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Telegram API timeout'));
      });

      if (params) req.write(postData);
      req.end();
    });
  }

  // ============================================================
  // Helpers
  // ============================================================

  /**
   * HEAD request to check if URL returns 200
   */
  private checkUrlExists(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      const protocol = url.startsWith('https') ? https : http;
      const request = protocol.request(
        url,
        { method: 'HEAD', timeout: 8000 },
        (response) => {
          resolve(response.statusCode === 200);
          response.resume();
        },
      );
      request.on('error', () => resolve(false));
      request.on('timeout', () => {
        request.destroy();
        resolve(false);
      });
      request.end();
    });
  }

  private getUptime(): string {
    const diff = Date.now() - this.stats.startedAt.getTime();
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${minutes}m`;
  }
}
