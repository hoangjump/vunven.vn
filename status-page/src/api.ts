import type { Env, DayBucket, HealthCheckResult } from './worker';

export interface StatusResponse {
  overall: 'operational' | 'degraded' | 'major_outage';
  components: ComponentStatus[];
  lastChecked: string;
}

export interface ComponentStatus {
  name: string;
  status: 'operational' | 'degraded' | 'down';
  uptime: number;
  responseTime: number;
  history: DayHistory[];
}

export interface DayHistory {
  date: string;
  status: 'up' | 'degraded' | 'down';
  avg_ms: number;
  uptime_percent: number;
}

export async function handleApiRequest(env: Env, corsHeaders: Record<string, string>): Promise<Response> {
  try {
    const names: string[] = JSON.parse(env.ENDPOINT_NAMES);

    // Get current status
    const currentData = await env.STATUS_KV.get('current_status', 'json') as {
      results: HealthCheckResult[];
      lastChecked: string;
    } | null;

    const components: ComponentStatus[] = await Promise.all(
      names.map(async (name) => {
        // Get history
        const historyKey = `history:${name}`;
        const history = await env.STATUS_KV.get(historyKey, 'json') as DayBucket[] | null;

        // Calculate uptime
        let uptime = 100;
        let totalChecks = 0;
        let upChecks = 0;

        if (history && history.length > 0) {
          for (const day of history) {
            totalChecks += day.checks;
            upChecks += day.upChecks + day.degradedChecks;
          }
          if (totalChecks > 0) {
            uptime = Math.round((upChecks / totalChecks) * 10000) / 100;
          }
        }

        // Get current response time
        const currentResult = currentData?.results.find(r => r.name === name);
        const responseTime = currentResult?.responseTime || 0;
        const currentStatus = currentResult?.status || 'up';

        // Map status
        const statusMap: Record<string, 'operational' | 'degraded' | 'down'> = {
          up: 'operational',
          degraded: 'degraded',
          down: 'down',
        };

        // Build day history
        const dayHistory: DayHistory[] = (history || []).map(day => {
          const dayUptime = day.checks > 0
            ? Math.round(((day.upChecks + day.degradedChecks) / day.checks) * 10000) / 100
            : 100;
          return {
            date: day.date,
            status: day.status,
            avg_ms: day.avgMs,
            uptime_percent: dayUptime,
          };
        });

        // Pad history to 90 days
        const paddedHistory = padHistory(dayHistory, 90);

        return {
          name,
          status: statusMap[currentStatus] || 'operational',
          uptime,
          responseTime,
          history: paddedHistory,
        };
      })
    );

    // Determine overall status
    let overall: 'operational' | 'degraded' | 'major_outage' = 'operational';
    const hasDown = components.some(c => c.status === 'down');
    const hasDegraded = components.some(c => c.status === 'degraded');

    if (hasDown) overall = 'major_outage';
    else if (hasDegraded) overall = 'degraded';

    const response: StatusResponse = {
      overall,
      components,
      lastChecked: currentData?.lastChecked || new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=30',
        ...corsHeaders,
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({
      overall: 'operational',
      components: [],
      lastChecked: new Date().toISOString(),
      error: 'Failed to fetch status data',
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders,
      },
    });
  }
}

function padHistory(history: DayHistory[], days: number): DayHistory[] {
  const result: DayHistory[] = [];
  const now = new Date();
  const historyMap = new Map(history.map(h => [h.date, h]));

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = date.toISOString().split('T')[0];
    const existing = historyMap.get(dateStr);

    if (existing) {
      result.push(existing);
    } else {
      result.push({
        date: dateStr,
        status: 'up',
        avg_ms: 0,
        uptime_percent: 100,
      });
    }
  }

  return result;
}
