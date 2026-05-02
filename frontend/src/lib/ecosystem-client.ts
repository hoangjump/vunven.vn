'use client';

import { ECOSYSTEM_TOKEN_HEADER } from '@/lib/ecosystem-shared';

type EcosystemJson = {
  meta?: {
    nextToken?: string;
    [key: string]: unknown;
  };
};

export async function fetchEcosystemJson<T extends EcosystemJson>(
  url: string,
  token: string,
  onNextToken: (token: string) => void,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      [ECOSYSTEM_TOKEN_HEADER]: token,
    },
    credentials: 'same-origin',
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(body || `Request failed with status ${response.status}`);
  }

  const json = (await response.json()) as T;
  const nextToken = json.meta?.nextToken;
  if (typeof nextToken === 'string' && nextToken) {
    onNextToken(nextToken);
  }
  return json;
}
