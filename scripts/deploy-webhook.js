#!/usr/bin/env node
// ================================================
// VunVen Deploy Webhook Server (Node.js)
// Lightweight HTTP server — no dependencies needed
// Triggered by GitHub Actions after CI passes
// ================================================
// Usage:
//   DEPLOY_SECRET=xxx node scripts/deploy-webhook.js
//   Or: systemctl start vunven-deploy
// ================================================

const http = require('http');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const url = require('url');

// ===== CONFIG =====
const PORT = process.env.DEPLOY_PORT || 9000;
const DEPLOY_DIR = process.env.DEPLOY_DIR || path.resolve(__dirname, '..');
const DEPLOY_SECRET = process.env.DEPLOY_SECRET || 'vunven-deploy-secret-2026';
const MAINTENANCE_SECRET = process.env.MAINTENANCE_SECRET || DEPLOY_SECRET;
const LOG_FILE = process.env.DEPLOY_LOG || path.join(DEPLOY_DIR, 'deploy.log');
const LAST_GOOD_COMMIT_FILE = path.join(DEPLOY_DIR, '.last-good-commit');

// Frontend URL for maintenance toggle (internal Docker network)
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';

// Logical service groups. The webhook API still accepts service=backend,
// but deployment now fans out to the concrete Compose services.
const SERVICE_CONFIG = {
  backend: {
    buildServices: ['backend-web-1', 'backend-web-2', 'backend-worker'],
    upServices: ['backend-web-1', 'backend-web-2', 'backend-worker', 'nginx'],
    healthCheck: 'http://localhost:3000/api/v1/health',
  },
  frontend: {
    buildServices: ['frontend'],
    upServices: ['frontend'],
    healthCheck: null,
  },
  admin: {
    buildServices: ['admin'],
    upServices: ['admin'],
    healthCheck: null,
  },
  staff: {
    buildServices: ['staff'],
    upServices: ['staff'],
    healthCheck: null,
  },
  events: {
    buildServices: ['events'],
    upServices: ['events'],
    healthCheck: null,
  },
  payments: {
    buildServices: ['payments'],
    upServices: ['payments'],
    healthCheck: null,
  },
  metabase: {
    buildServices: [],
    upServices: ['metabase'],
    healthCheck: null,
  },
};
const SERVICES = Object.keys(SERVICE_CONFIG);

// ===== LOGGING =====
function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    fs.appendFileSync(LOG_FILE, line + '\n');
  } catch { /* ignore log write errors */ }
}

// ===== EXEC HELPER =====
function run(cmd, opts = {}) {
  log(`  $ ${cmd}`);
  try {
    const output = execSync(cmd, {
      cwd: opts.cwd || DEPLOY_DIR,
      encoding: 'utf8',
      timeout: opts.timeout || 600_000, // 10 min default
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    if (output.trim()) log(`  → ${output.trim().slice(0, 500)}`);
    return { ok: true, output: output.trim() };
  } catch (err) {
    log(`  ❌ Command failed: ${err.message?.slice(0, 300)}`);
    return { ok: false, output: err.stderr || err.message };
  }
}

function unique(list) {
  return [...new Set((list || []).filter(Boolean))];
}

function sanitizeGitRef(value, fallback = 'main') {
  if (!value || typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (!/^[A-Za-z0-9._/@-]+$/.test(trimmed)) return fallback;
  return trimmed;
}

function getBuildServices(service) {
  return unique(SERVICE_CONFIG[service]?.buildServices || []);
}

function getUpServices(service) {
  return unique(SERVICE_CONFIG[service]?.upServices || []);
}

function getHealthCheckUrl(service) {
  return SERVICE_CONFIG[service]?.healthCheck || null;
}

// ===== HEALTH CHECK =====
function healthCheck(urlStr, retries = 90) {
  return new Promise((resolve) => {
    if (!urlStr) return resolve(true);

    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get(urlStr, { timeout: 3000 }, (res) => {
        if (res.statusCode >= 200 && res.statusCode < 500) {
          resolve(true);
          return;
        }

        log(`  ⚠️ Health check attempt ${attempts}/${retries} returned ${res.statusCode}`);
        res.resume();

        if (attempts < retries) {
          setTimeout(check, 1000);
        } else {
          resolve(false);
        }
      });
      req.on('error', () => {
        if (attempts < retries) {
          setTimeout(check, 1000);
        } else {
          resolve(false);
        }
      });
      req.on('timeout', () => {
        req.destroy();
        if (attempts < retries) {
          setTimeout(check, 1000);
        } else {
          resolve(false);
        }
      });
    };
    check();
  });
}

// ===== DEPLOY FUNCTIONS =====

async function syncRepo(targetRef, branch = 'main') {
  const safeBranch = sanitizeGitRef(branch, 'main');
  const safeTargetRef = targetRef ? sanitizeGitRef(targetRef, `origin/${safeBranch}`) : `origin/${safeBranch}`;

  log(`🔄 Syncing repository to ${safeTargetRef} (branch=${safeBranch})`);
  run(`git fetch origin ${safeBranch} --prune`);

  const commitCheck = run(`git rev-parse --verify ${safeTargetRef}`);
  if (!commitCheck.ok) {
    log(`⚠️ Could not resolve ${safeTargetRef}, falling back to origin/${safeBranch}`);
    run(`git reset --hard origin/${safeBranch}`);
    return;
  }

  run(`git reset --hard ${safeTargetRef}`);
}

async function deployService(service) {
  log(`🔄 Deploying ${service}...`);

  const buildServices = getBuildServices(service);
  const upServices = getUpServices(service);

  if (buildServices.length > 0) {
    const buildResult = run(`docker-compose build ${buildServices.join(' ')}`);
    if (!buildResult.ok) {
      log(`❌ Build failed for ${service}`);
      return false;
    }
  }

  const upResult = run(`docker-compose up -d ${upServices.join(' ')}`);
  if (!upResult.ok) {
    log(`❌ Failed to start ${service}`);
    return false;
  }

  // Health check if applicable
  const healthUrl = getHealthCheckUrl(service);
  if (healthUrl) {
    const healthy = await healthCheck(healthUrl);
    if (!healthy) {
      log(`❌ Health check failed for ${service}!`);
      return false;
    }
  }

  // Restart cloudflared if payments was deployed (to update tunnel routing)
  if (service === 'payments') {
    log(`🔄 Restarting cloudflared to update tunnel...`);
    run(`docker-compose restart cloudflared`);
    // Wait for cloudflared to reconnect
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  log(`✅ ${service} deployed successfully`);
  return true;
}

// ===== MAINTENANCE MODE =====
function setMaintenance(on) {
  const action = on ? 'on' : 'off';
  const maintUrl = `${FRONTEND_URL}/api/maintenance?secret=${encodeURIComponent(MAINTENANCE_SECRET)}&action=${action}`;
  log(`🔧 Maintenance mode: ${action.toUpperCase()}`);
  try {
    const res = http.request(maintUrl, { method: 'POST', timeout: 5000 });
    res.on('error', () => log(`  ⚠️ Could not toggle maintenance (frontend may be down)`));
    res.end();
  } catch {
    log(`  ⚠️ Could not toggle maintenance`);
  }
}

async function deploy(services, options = {}) {
  const {
    sha,
    branch = 'main',
    actor = 'unknown',
    source = 'unknown',
  } = options;

  log(`🚀 Deploy request metadata: branch=${branch} sha=${sha || 'latest'} actor=${actor} source=${source}`);

  // 🔧 Turn ON maintenance mode for users
  setMaintenance(true);

  // Save current commit for rollback
  const currentCommit = run('git rev-parse HEAD').output;
  if (currentCommit) {
    try {
      fs.writeFileSync(LAST_GOOD_COMMIT_FILE, currentCommit);
    } catch { /* ignore */ }
  }

  // Sync to the exact target commit/branch (once, not per service)
  await syncRepo(sha, branch);

  // Deploy each service
  const results = {};
  for (const service of services) {
    if (!SERVICES.includes(service)) {
      log(`⚠️ Unknown service: ${service}, skipping`);
      results[service] = false;
      continue;
    }
    results[service] = await deployService(service);
  }

  // If backend failed, auto-rollback
  if (results.backend === false) {
    log('⚠️ Backend deploy failed — auto-rolling back...');
    await rollback();
  }

  // Update last good commit on success
  const allOk = Object.values(results).every(Boolean);
  if (allOk) {
    const newCommit = run('git rev-parse HEAD').output;
    if (newCommit) {
      try {
        fs.writeFileSync(LAST_GOOD_COMMIT_FILE, newCommit);
      } catch { /* ignore */ }
    }
  }

  // 🔧 Turn OFF maintenance mode — deploy done
  setMaintenance(false);

  return results;
}

async function rollback(targetCommit) {
  log('⏪ Rolling back...');

  // Determine target
  if (!targetCommit) {
    try {
      targetCommit = fs.readFileSync(LAST_GOOD_COMMIT_FILE, 'utf8').trim();
    } catch {
      log('❌ No .last-good-commit found');
      return false;
    }
  }

  log(`  Target commit: ${targetCommit}`);

  // Use git reset instead of checkout (avoids detached HEAD)
  run(`git fetch origin main`);
  run(`git reset --hard ${targetCommit}`);

  // Rebuild all services
  const rollbackTargets = ['backend', 'frontend', 'admin', 'staff', 'events', 'payments'];
  const buildTargets = unique(rollbackTargets.flatMap(getBuildServices));
  const upTargets = unique(rollbackTargets.flatMap(getUpServices));

  if (buildTargets.length > 0) {
    run(`docker-compose build ${buildTargets.join(' ')}`);
  }
  run(`docker-compose up -d ${upTargets.join(' ')}`);

  // Verify
  const healthy = await healthCheck(getHealthCheckUrl('backend'));
  if (healthy) {
    setMaintenance(false);
    log('✅ Rollback successful');
    return true;
  } else {
    setMaintenance(false);
    log('❌ Health check failed after rollback!');
    return false;
  }
}

// ===== HTTP SERVER =====
const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const query = parsed.query;

  // CORS + JSON response
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Only accept POST (and GET for status check)
  if (req.method === 'GET' && parsed.pathname === '/status') {
    const commit = run('git rev-parse --short HEAD').output;
    res.writeHead(200);
    res.end(JSON.stringify({
      ok: true,
      commit,
      uptime: process.uptime(),
      deployDir: DEPLOY_DIR,
    }));
    return;
  }

  if (req.method !== 'POST') {
    res.writeHead(405);
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
    return;
  }

  // Verify secret
  if (query.secret !== DEPLOY_SECRET) {
    log(`⚠️ Invalid secret from ${req.socket.remoteAddress}`);
    res.writeHead(403);
    res.end(JSON.stringify({ ok: false, error: 'Invalid secret' }));
    return;
  }

  const action = query.action || 'deploy';
  const serviceParam = query.service || 'all';
  const services = serviceParam === 'all'
    ? SERVICES
    : serviceParam.split(',').map(service => service.trim()).filter(Boolean);

  const branch = sanitizeGitRef(query.branch, 'main');
  const sha = query.sha ? sanitizeGitRef(query.sha, '') : '';
  const actor = typeof query.actor === 'string' ? query.actor : 'unknown';
  const source = typeof query.source === 'string' ? query.source : 'unknown';

  log(
    `📥 Received: action=${action} service=${serviceParam} branch=${branch} sha=${sha || 'latest'} actor=${actor} source=${source} from ${req.socket.remoteAddress}`,
  );

  // Respond immediately, process async
  res.writeHead(200);
  res.end(JSON.stringify({ ok: true, message: `${action} started`, services }));

  // Execute action
  try {
    switch (action) {
      case 'deploy':
        await deploy(services, { sha, branch, actor, source });
        break;
      case 'rollback':
        await rollback(query.commit);
        break;
      default:
        log(`Unknown action: ${action}`);
    }
  } catch (err) {
    log(`❌ Error during ${action}: ${err.message}`);
  }
});

server.listen(PORT, () => {
  log(`🚀 Deploy webhook server running on port ${PORT}`);
  log(`   Deploy dir: ${DEPLOY_DIR}`);
  log(`   Services: ${SERVICES.join(', ')}`);
  log(`   Health check: ${getHealthCheckUrl('backend') || 'none'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => { log('Shutting down...'); server.close(); process.exit(0); });
process.on('SIGINT', () => { log('Shutting down...'); server.close(); process.exit(0); });
