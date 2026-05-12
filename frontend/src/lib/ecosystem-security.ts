import 'server-only';

import crypto from 'crypto';
import { cookies, headers } from 'next/headers';
import type { NextRequest } from 'next/server';
import {
  ECOSYSTEM_SESSION_COOKIE,
  ECOSYSTEM_SESSION_HEADER,
  ECOSYSTEM_TOKEN_HEADER,
  type EcosystemScope,
} from '@/lib/ecosystem-shared';

type WebTokenPayload = {
  sid: string;
  scope: EcosystemScope;
  method: string;
  iat: number;
  exp: number;
  nonce: string;
};

const DEFAULT_TOKEN_TTL_SECONDS = 60;
function getSigningSecret(): string {
  return process.env.WEB_SIGNING_SECRET || 'dev-web-signing-secret';
}

function getInternalKey(): string {
  const key = process.env.ECOSYSTEM_INTERNAL_KEY || '';
  if (!key) {
    throw new Error('Missing ECOSYSTEM_INTERNAL_KEY');
  }
  return key;
}

function nowInSeconds(): number {
  return Math.floor(Date.now() / 1000);
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, 'base64url').toString('utf8');
}

function sign(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
}

function getBackendBaseUrl(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:3000';
  const trimmed = raw.replace(/\/$/, '');
  if (trimmed.endsWith('/api/v1')) {
    return trimmed;
  }
  return `${trimmed}/api/v1`;
}

export function getSessionIdForServerRender(): string | null {
  const cookieStore = cookies();
  const headerStore = headers();
  return (
    cookieStore.get(ECOSYSTEM_SESSION_COOKIE)?.value ||
    headerStore.get(ECOSYSTEM_SESSION_HEADER) ||
    null
  );
}

export function getSessionIdFromRequest(request: NextRequest): string | null {
  return (
    request.cookies.get(ECOSYSTEM_SESSION_COOKIE)?.value ||
    request.headers.get(ECOSYSTEM_SESSION_HEADER) ||
    null
  );
}

export function createWebToken(
  sessionId: string,
  scope: EcosystemScope,
  method = 'GET',
): string {
  const issuedAt = nowInSeconds();
  const payload: WebTokenPayload = {
    sid: sessionId,
    scope,
    method: method.toUpperCase(),
    iat: issuedAt,
    exp: issuedAt + DEFAULT_TOKEN_TTL_SECONDS,
    nonce: crypto.randomUUID(),
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function validateWebToken(
  request: NextRequest,
  scope: EcosystemScope,
  method = 'GET',
): string {
  const token = request.headers.get(ECOSYSTEM_TOKEN_HEADER);
  if (!token) {
    throw new Error('Missing ecosystem token');
  }

  const [encodedPayload, signature] = token.split('.');
  if (!encodedPayload || !signature) {
    throw new Error('Malformed ecosystem token');
  }

  const expectedSignature = sign(encodedPayload);
  const providedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (
    providedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    throw new Error('Invalid ecosystem token signature');
  }

  let payload: WebTokenPayload;
  try {
    payload = JSON.parse(base64UrlDecode(encodedPayload)) as WebTokenPayload;
  } catch {
    throw new Error('Invalid ecosystem token payload');
  }

  const currentTime = nowInSeconds();
  const sessionId = getSessionIdFromRequest(request) || payload.sid;

  if (!sessionId) {
    throw new Error('Missing anonymous session');
  }
  if (payload.sid !== sessionId) {
    throw new Error('Session mismatch');
  }
  if (payload.scope !== scope) {
    throw new Error('Scope mismatch');
  }
  if (payload.method !== method.toUpperCase()) {
    throw new Error('Method mismatch');
  }
  if (payload.exp <= currentTime) {
    throw new Error('Token expired');
  }
  if (!payload.nonce) {
    throw new Error('Missing token nonce');
  }

  return sessionId;
}

export async function fetchProtectedBackend(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const url = `${getBackendBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(init?.headers);
  headers.set('X-VunVen-Internal-Key', getInternalKey());
  headers.set('X-VunVen-Caller', 'web-bff');

  return fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
  });
}
