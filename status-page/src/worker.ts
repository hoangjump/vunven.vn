import { handleApiRequest } from './api';

export interface Env {
  STATUS_KV: KVNamespace;
  ENDPOINTS: string;
  ENDPOINT_NAMES: string;
  CHECK_TIMEOUT_MS: string;
}

export interface HealthCheckResult {
  name: string;
  url: string;
  status: 'up' | 'degraded' | 'down';
  responseTime: number;
  timestamp: string;
  statusCode: number;
}

export interface HistoryEntry {
  timestamp: string;
  status: 'up' | 'degraded' | 'down';
  responseTime: number;
  statusCode: number;
}

export interface DayBucket {
  date: string;
  checks: number;
  upChecks: number;
  degradedChecks: number;
  downChecks: number;
  totalResponseTime: number;
  status: 'up' | 'degraded' | 'down';
  avgMs: number;
}

const HISTORY_DAYS = 90;
const BUCKET_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

async function checkEndpoint(url: string, timeoutMs: number): Promise<{ status: 'up' | 'degraded' | 'down'; responseTime: number; statusCode: number }> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent': 'VunVen-StatusChecker/1.0',
      },
    });

    clearTimeout(timeout);
    const responseTime = Date.now() - start;
    const statusCode = response.status;

    if (statusCode >= 200 && statusCode < 300) {
      // Degraded if response time > 3s
      if (responseTime > 3000) {
        return { status: 'degraded', responseTime, statusCode };
      }
      return { status: 'up', responseTime, statusCode };
    } else if (statusCode >= 500) {
      return { status: 'down', responseTime, statusCode };
    } else {
      return { status: 'degraded', responseTime, statusCode };
    }
  } catch (error) {
    const responseTime = Date.now() - start;
    return { status: 'down', responseTime, statusCode: 0 };
  }
}

function getDateString(date: Date): string {
  return date.toISOString().split('T')[0];
}

function getBucketKey(date: Date): string {
  const bucketTime = Math.floor(date.getTime() / BUCKET_INTERVAL_MS) * BUCKET_INTERVAL_MS;
  return new Date(bucketTime).toISOString();
}

async function updateHistory(kv: KVNamespace, name: string, result: HealthCheckResult): Promise<void> {
  const historyKey = `history:${name}`;
  const now = new Date();
  const today = getDateString(now);

  // Get existing daily history
  const existingData = await kv.get(historyKey, 'json') as DayBucket[] | null;
  const history: DayBucket[] = existingData || [];

  // Find or create today's bucket
  let todayBucket = history.find(h => h.date === today);
  if (!todayBucket) {
    todayBucket = {
      date: today,
      checks: 0,
      upChecks: 0,
      degradedChecks: 0,
      downChecks: 0,
      totalResponseTime: 0,
      status: 'up',
      avgMs: 0,
    };
    history.push(todayBucket);
  }

  // Update today's bucket
  todayBucket.checks++;
  todayBucket.totalResponseTime += result.responseTime;
  todayBucket.avgMs = Math.round(todayBucket.totalResponseTime / todayBucket.checks);

  if (result.status === 'up') todayBucket.upChecks++;
  else if (result.status === 'degraded') todayBucket.degradedChecks++;
  else todayBucket.downChecks++;

  // Calculate day status based on uptime percentage
  const uptimePercent = ((todayBucket.upChecks + todayBucket.degradedChecks) / todayBucket.checks) * 100;
  if (uptimePercent >= 99.5) todayBucket.status = 'up';
  else if (uptimePercent >= 95) todayBucket.status = 'degraded';
  else todayBucket.status = 'down';

  // Trim to 90 days
  const cutoffDate = getDateString(new Date(now.getTime() - HISTORY_DAYS * 24 * 60 * 60 * 1000));
  const trimmedHistory = history
    .filter(h => h.date >= cutoffDate)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Save history
  await kv.put(historyKey, JSON.stringify(trimmedHistory), {
    expirationTtl: 60 * 60 * 24 * 95, // 95 days TTL
  });
}

async function calculateUptime(kv: KVNamespace, name: string): Promise<number> {
  const historyKey = `history:${name}`;
  const history = await kv.get(historyKey, 'json') as DayBucket[] | null;

  if (!history || history.length === 0) return 100;

  let totalChecks = 0;
  let upChecks = 0;

  for (const day of history) {
    totalChecks += day.checks;
    upChecks += day.upChecks + day.degradedChecks;
  }

  if (totalChecks === 0) return 100;
  return Math.round((upChecks / totalChecks) * 10000) / 100;
}

async function runHealthChecks(env: Env): Promise<void> {
  const endpoints: string[] = JSON.parse(env.ENDPOINTS);
  const names: string[] = JSON.parse(env.ENDPOINT_NAMES);
  const timeoutMs = parseInt(env.CHECK_TIMEOUT_MS) || 10000;
  const now = new Date().toISOString();

  const results: HealthCheckResult[] = await Promise.all(
    endpoints.map(async (url, index) => {
      const name = names[index] || url;
      const check = await checkEndpoint(url, timeoutMs);
      return {
        name,
        url,
        status: check.status,
        responseTime: check.responseTime,
        timestamp: now,
        statusCode: check.statusCode,
      };
    })
  );

  // Store current status
  await env.STATUS_KV.put('current_status', JSON.stringify({
    results,
    lastChecked: now,
  }));

  // Update history for each endpoint
  await Promise.all(
    results.map(result => updateHistory(env.STATUS_KV, result.name, result))
  );
}

export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runHealthChecks(env));
  },

  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // API routes
    if (url.pathname === '/api/status') {
      return handleApiRequest(env, corsHeaders);
    }

    // Serve static HTML for all other routes
    // In Cloudflare Pages, static assets are served automatically
    // For Workers Sites, we serve index.html
    try {
      // Try to get the asset from KV (Workers Sites)
      const assetKey = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      
      // For Cloudflare Pages deployment, the static files are served automatically
      // This fallback serves index.html for SPA routing
      return new Response(getIndexHtml(), {
        headers: {
          'Content-Type': 'text/html;charset=UTF-8',
          ...corsHeaders,
        },
      });
    } catch (e) {
      return new Response('Not Found', { status: 404 });
    }
  },
};

function getIndexHtml(): string {
  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VunVen Status</title></head>
<body><p>Loading status page...</p><script>window.location.href='/index.html';</script></body>
</html>`;
}
