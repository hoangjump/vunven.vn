const DEFAULT_API_ORIGIN = 'http://localhost:3000';

export function getApiBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_ORIGIN;
  const trimmed = raw.replace(/\/$/, '');

  if (trimmed.endsWith('/api/v1')) {
    return trimmed;
  }

  return `${trimmed}/api/v1`;
}

export function getApiOrigin(): string {
  return getApiBaseUrl().replace(/\/api\/v1$/, '');
}