import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createSign } from 'crypto';
import * as http2 from 'http2';
import { UserDevice } from '@modules/user-devices/entities/user-device.entity';

export type ApnsNativePushStatus =
  | 'sent'
  | 'partial_failed'
  | 'failed'
  | 'skipped_no_device_token'
  | 'skipped_apns_not_configured';

type ApnsPushPayload = {
  title: string;
  body: string;
  metadata: Record<string, unknown>;
};

type ApnsSendResult = {
  status: ApnsNativePushStatus;
  successCount: number;
  failureCount: number;
  totalDevices: number;
  reason?: string;
  failureReasons?: string[];
  attemptedEnvironments?: Array<'sandbox' | 'production'>;
};

type ApnsBatchResult = ApnsSendResult & {
  failedDevices: UserDevice[];
};

@Injectable()
export class ApnsPushService {
  private readonly logger = new Logger(ApnsPushService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendToDevices(devices: UserDevice[], payload: ApnsPushPayload): Promise<ApnsSendResult> {
    const apnsDevices = devices.filter(
      (device) =>
        device.pushToken &&
        device.pushToken.trim() &&
        String(device.pushProvider || '').toLowerCase() === 'apns',
    );

    if (apnsDevices.length === 0) {
      return {
        status: 'skipped_no_device_token',
        successCount: 0,
        failureCount: 0,
        totalDevices: 0,
      };
    }

    const config = this.getConfig();
    if (!config) {
      return {
        status: 'skipped_apns_not_configured',
        successCount: 0,
        failureCount: apnsDevices.length,
        totalDevices: apnsDevices.length,
        reason: 'missing_apns_config',
        failureReasons: ['missing_apns_config'],
      };
    }

    const primaryResult = await this.sendBatch(apnsDevices, payload, config, config.environment);
    if (!this.shouldRetryOppositeEnvironment(primaryResult)) {
      return {
        ...primaryResult,
        attemptedEnvironments: [config.environment],
      };
    }

    const fallbackEnvironment = config.environment === 'sandbox' ? 'production' : 'sandbox';
    this.logger.warn(
      `APNs returned BadDeviceToken for ${primaryResult.failedDevices.length} device(s) on ${config.environment}; retrying ${fallbackEnvironment}`,
    );
    const retryResult = await this.sendBatch(
      primaryResult.failedDevices,
      payload,
      config,
      fallbackEnvironment,
    );

    const successCount = primaryResult.successCount + retryResult.successCount;
    const failureCount = retryResult.failureCount;
    const failureReasons = this.uniqueFailureReasonsFromStrings(retryResult.failureReasons || []);

    return {
      status:
        successCount === apnsDevices.length
          ? 'sent'
          : successCount > 0
            ? 'partial_failed'
            : 'failed',
      successCount,
      failureCount,
      totalDevices: apnsDevices.length,
      reason: failureReasons[0],
      failureReasons,
      attemptedEnvironments: [config.environment, fallbackEnvironment],
    };
  }

  private async sendBatch(
    devices: UserDevice[],
    payload: ApnsPushPayload,
    config: {
      keyId: string;
      teamId: string;
      bundleId: string;
      privateKey: string;
    },
    environment: 'sandbox' | 'production',
  ): Promise<ApnsBatchResult> {
    const jwt = this.createProviderToken(config);
    const origin =
      environment === 'sandbox'
        ? 'https://api.sandbox.push.apple.com'
        : 'https://api.push.apple.com';
    const client = http2.connect(origin);

    try {
      const results = await Promise.all(
        devices.map((device) =>
          this.sendOne(client, config.bundleId, jwt, device.pushToken!, payload).then((result) => ({
            ...result,
            device,
          })),
        ),
      );
      const successCount = results.filter((result) => result.ok).length;
      const failureCount = results.length - successCount;
      const failedDevices = results
        .filter((result) => !result.ok)
        .map((result) => result.device);

      if (failureCount > 0) {
        const reasons = this.uniqueFailureReasons(results);
        this.logger.warn(
          `APNs ${environment} send partial failure: success=${successCount}, failed=${failureCount}, reasons=${reasons.join(', ')}`,
        );
      }

      const failureReasons = this.uniqueFailureReasons(results);
      return {
        status:
          successCount === results.length
            ? 'sent'
            : successCount > 0
              ? 'partial_failed'
              : 'failed',
        successCount,
        failureCount,
        totalDevices: results.length,
        reason: failureReasons[0],
        failureReasons,
        failedDevices,
      };
    } finally {
      client.close();
    }
  }

  private shouldRetryOppositeEnvironment(result: ApnsBatchResult) {
    const reasons = result.failureReasons || [];
    return (
      result.failedDevices.length > 0 &&
      reasons.length === 1 &&
      reasons[0] === 'BadDeviceToken'
    );
  }

  private uniqueFailureReasons(results: Array<{ ok: boolean; reason?: string }>) {
    return this.uniqueFailureReasonsFromStrings(
      results
        .filter((result) => !result.ok)
        .map((result) => result.reason || 'unknown_apns_error'),
    );
  }

  private uniqueFailureReasonsFromStrings(reasons: string[]) {
    return [
      ...new Set(reasons),
    ].slice(0, 5);
  }

  private getConfig():
    | {
        keyId: string;
        teamId: string;
        bundleId: string;
        privateKey: string;
        environment: 'sandbox' | 'production';
      }
    | null {
    const keyId = this.configService.get<string>('APNS_KEY_ID');
    const teamId = this.configService.get<string>('APNS_TEAM_ID');
    const bundleId =
      this.configService.get<string>('APNS_BUNDLE_ID') ||
      this.configService.get<string>('IOS_BUNDLE_ID');
    const privateKey = this.getPrivateKey();
    const rawEnv = this.configService.get<string>('APNS_ENV', 'production').toLowerCase();
    const environment = rawEnv === 'sandbox' ? 'sandbox' : 'production';

    if (!keyId || !teamId || !bundleId || !privateKey) return null;
    return { keyId, teamId, bundleId, privateKey, environment };
  }

  private getPrivateKey(): string | null {
    const base64 = this.configService.get<string>('APNS_PRIVATE_KEY_BASE64');
    if (base64) {
      return Buffer.from(base64, 'base64').toString('utf8');
    }

    const raw = this.configService.get<string>('APNS_PRIVATE_KEY');
    if (!raw) return null;
    return raw.replace(/\\n/g, '\n');
  }

  private createProviderToken(config: { keyId: string; teamId: string; privateKey: string }) {
    const header = this.base64UrlJson({ alg: 'ES256', kid: config.keyId });
    const claims = this.base64UrlJson({
      iss: config.teamId,
      iat: Math.floor(Date.now() / 1000),
    });
    const signingInput = `${header}.${claims}`;
    const derSignature = createSign('SHA256').update(signingInput).sign(config.privateKey);
    return `${signingInput}.${this.derToJoseSignature(derSignature)}`;
  }

  private async sendOne(
    client: http2.ClientHttp2Session,
    bundleId: string,
    jwt: string,
    token: string,
    payload: ApnsPushPayload,
  ): Promise<{ ok: boolean; reason?: string }> {
    return new Promise((resolve) => {
      const cleanToken = token.replace(/\s/g, '');
      const request = client.request({
        ':method': 'POST',
        ':path': `/3/device/${cleanToken}`,
        authorization: `bearer ${jwt}`,
        'apns-topic': bundleId,
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'content-type': 'application/json',
      });

      let status = 0;
      let responseBody = '';
      request.setEncoding('utf8');
      request.on('response', (headers) => {
        status = Number(headers[':status'] || 0);
      });
      request.on('data', (chunk) => {
        responseBody += chunk;
      });
      request.on('end', () => {
        if (status >= 200 && status < 300) {
          resolve({ ok: true });
          return;
        }

        let reason = `http_${status}`;
        try {
          const parsed = JSON.parse(responseBody);
          if (parsed?.reason) reason = parsed.reason;
        } catch {
          // APNs may return an empty body for some transport errors.
        }
        resolve({ ok: false, reason });
      });
      request.on('error', (error) => resolve({ ok: false, reason: error.message }));
      request.end(JSON.stringify(this.toApnsPayload(payload)));
    });
  }

  private toApnsPayload(payload: ApnsPushPayload) {
    return {
      aps: {
        alert: {
          title: payload.title,
          body: payload.body,
        },
        sound: 'default',
      },
      ...payload.metadata,
    };
  }

  private base64UrlJson(value: Record<string, unknown>) {
    return this.base64Url(Buffer.from(JSON.stringify(value)));
  }

  private base64Url(value: Buffer) {
    return value
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  }

  private derToJoseSignature(derSignature: Buffer) {
    let offset = 0;
    if (derSignature[offset++] !== 0x30) {
      throw new Error('Invalid ECDSA signature');
    }

    const sequenceLength = this.readDerLength(derSignature, offset);
    offset = sequenceLength.offset;

    const r = this.readDerInteger(derSignature, offset);
    offset = r.offset;
    const s = this.readDerInteger(derSignature, offset);

    return this.base64Url(Buffer.concat([this.toFixedInteger(r.value), this.toFixedInteger(s.value)]));
  }

  private readDerLength(buffer: Buffer, offset: number) {
    const first = buffer[offset++];
    if (first < 0x80) return { length: first, offset };

    const bytes = first & 0x7f;
    let length = 0;
    for (let index = 0; index < bytes; index += 1) {
      length = (length << 8) | buffer[offset++];
    }
    return { length, offset };
  }

  private readDerInteger(buffer: Buffer, offset: number) {
    if (buffer[offset++] !== 0x02) {
      throw new Error('Invalid ECDSA integer');
    }
    const length = this.readDerLength(buffer, offset);
    offset = length.offset;
    return {
      value: buffer.subarray(offset, offset + length.length),
      offset: offset + length.length,
    };
  }

  private toFixedInteger(value: Buffer) {
    let normalized = value;
    while (normalized.length > 0 && normalized[0] === 0) {
      normalized = normalized.subarray(1);
    }
    if (normalized.length > 32) {
      normalized = normalized.subarray(normalized.length - 32);
    }
    if (normalized.length === 32) return normalized;
    return Buffer.concat([Buffer.alloc(32 - normalized.length), normalized]);
  }
}
