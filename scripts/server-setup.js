#!/usr/bin/env node
// ================================================
// VunVen Server Setup Script
// Run on server: node scripts/server-setup.js
// ================================================

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const NC = '\x1b[0m';

function log(msg, color = NC) {
  console.log(`${color}${msg}${NC}`);
}

function run(cmd, opts = {}) {
  log(`  $ ${cmd}`, CYAN);
  try {
    const result = execSync(cmd, { 
      encoding: 'utf8', 
      stdio: opts.silent ? 'pipe' : 'inherit',
      ...opts 
    });
    return { ok: true, output: result };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function checkCommand(cmd) {
  try {
    execSync(`which ${cmd}`, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  log('\n🚀 VunVen Server Setup', YELLOW);
  log('='.repeat(50));

  const projectDir = path.resolve(__dirname, '..');
  process.chdir(projectDir);
  log(`\n📁 Project directory: ${projectDir}`);

  // ===== Step 1: Check prerequisites =====
  log('\n📋 Step 1: Checking prerequisites...', YELLOW);

  const checks = [
    { name: 'Docker', cmd: 'docker', install: 'curl -fsSL https://get.docker.com | sh' },
    { name: 'Docker Compose', cmd: 'docker-compose', install: 'sudo apt install docker-compose-plugin' },
    { name: 'Node.js', cmd: 'node', install: 'curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs' },
    { name: 'Git', cmd: 'git', install: 'sudo apt install git' },
  ];

  let allOk = true;
  for (const check of checks) {
    const exists = checkCommand(check.cmd);
    if (exists) {
      log(`  ✅ ${check.name}`, GREEN);
    } else {
      log(`  ❌ ${check.name} — Install: ${check.install}`, RED);
      allOk = false;
    }
  }

  if (!allOk) {
    log('\n⚠️  Please install missing prerequisites first.', RED);
    process.exit(1);
  }

  // ===== Step 2: Check .env file =====
  log('\n📋 Step 2: Checking .env file...', YELLOW);

  const envFile = path.join(projectDir, '.env');
  const envExampleFile = path.join(projectDir, '.env.example');

  if (!fs.existsSync(envFile)) {
    if (fs.existsSync(envExampleFile)) {
      log('  📝 Creating .env from .env.example...', CYAN);
      fs.copyFileSync(envExampleFile, envFile);
      log('  ⚠️  Please edit .env with your secrets before continuing!', YELLOW);
      log(`     nano ${envFile}`, CYAN);
      const answer = await ask('\nHave you configured .env? (y/N) ');
      if (answer.toLowerCase() !== 'y') {
        log('Please configure .env first, then run this script again.', YELLOW);
        process.exit(0);
      }
    } else {
      log('  ❌ No .env or .env.example found!', RED);
      process.exit(1);
    }
  } else {
    log('  ✅ .env exists', GREEN);
  }

  // ===== Step 3: Generate deploy secret =====
  log('\n📋 Step 3: Setting up deploy webhook...', YELLOW);

  let deploySecret = process.env.DEPLOY_SECRET;
  if (!deploySecret) {
    deploySecret = require('crypto').randomBytes(32).toString('hex');
    log(`  🔑 Generated DEPLOY_SECRET: ${deploySecret.slice(0, 16)}...`, CYAN);
  }

  // Create systemd service file
  const serviceContent = `[Unit]
Description=VunVen Deploy Webhook
After=network.target docker.service
Wants=docker.service

[Service]
Type=simple
User=${process.env.USER || 'deploy'}
WorkingDirectory=${projectDir}
Environment=DEPLOY_SECRET=${deploySecret}
Environment=DEPLOY_DIR=${projectDir}
Environment=NODE_ENV=production
ExecStart=/usr/bin/node ${projectDir}/scripts/deploy-webhook.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
`;

  const serviceFile = '/tmp/vunven-deploy.service';
  fs.writeFileSync(serviceFile, serviceContent);
  log('  📝 Created systemd service file', GREEN);

  log('\n  To install the service, run:', YELLOW);
  log(`    sudo cp ${serviceFile} /etc/systemd/system/vunven-deploy.service`, CYAN);
  log('    sudo systemctl daemon-reload', CYAN);
  log('    sudo systemctl enable vunven-deploy', CYAN);
  log('    sudo systemctl start vunven-deploy', CYAN);

  // ===== Step 4: Cloudflare Tunnel setup info =====
  log('\n📋 Step 4: Cloudflare Tunnel Setup', YELLOW);
  log(`
  1. Go to: https://one.dash.cloudflare.com/
  2. Networks → Tunnels → Create a tunnel
  3. Name: "vunven-server"
  4. Copy the CLOUDFLARE_TUNNEL_TOKEN
  5. Add to .env: CLOUDFLARE_TUNNEL_TOKEN=xxx

  6. Add Public Hostnames:
     ┌──────────────────────┬─────────────────────────┐
     │ Hostname             │ Service                 │
     ├──────────────────────┼─────────────────────────┤
     │ vunven.vn            │ http://localhost:3001   │
     │ api.vunven.vn        │ http://localhost:3000   │
     │ admin.vunven.vn      │ http://localhost:3002   │
     │ nhanvien.vunven.vn   │ http://localhost:3003   │
     │ events.vunven.vn     │ http://localhost:3004   │
     │ deploy.vunven.vn     │ http://localhost:9000   │
     └──────────────────────┴─────────────────────────┘
`, CYAN);

  // ===== Step 5: GitHub Secrets =====
  log('📋 Step 5: GitHub Secrets Setup', YELLOW);
  log(`
  Go to: https://github.com/hoangjump/VunVen/settings/secrets/actions

  Add these Repository Secrets:
  ┌─────────────────────┬─────────────────────────────────────┐
  │ Secret Name         │ Value                               │
  ├─────────────────────┼─────────────────────────────────────┤
  │ DEPLOY_WEBHOOK_URL  │ https://deploy.vunven.vn/deploy     │
  │ DEPLOY_SECRET       │ ${deploySecret.slice(0, 16)}...                         │
  └─────────────────────┴─────────────────────────────────────┘

  Full DEPLOY_SECRET (copy this):
  ${deploySecret}
`, CYAN);

  // ===== Step 6: Start services =====
  log('📋 Step 6: Starting services...', YELLOW);

  const startNow = await ask('\nStart Docker services now? (y/N) ');
  if (startNow.toLowerCase() === 'y') {
    log('\n  🐳 Building and starting containers...', CYAN);
    run('docker-compose up -d --build');

    // Wait for services
    log('\n  ⏳ Waiting for services to start...', CYAN);
    await new Promise(r => setTimeout(r, 10000));

    // Health check
    log('\n  🏥 Health check...', CYAN);
    const healthResult = run('curl -sf http://localhost:3000/api/v1/health', { silent: true });
    if (healthResult.ok) {
      log('  ✅ Backend is healthy!', GREEN);
    } else {
      log('  ⚠️  Backend not responding yet. Check logs: docker logs cashback_backend', YELLOW);
    }
  }

  // ===== Summary =====
  log('\n' + '='.repeat(50), YELLOW);
  log('🎉 Setup Complete!', GREEN);
  log('='.repeat(50));
  log(`
Next steps:
1. Configure Cloudflare Tunnel (Step 4 above)
2. Add GitHub Secrets (Step 5 above)
3. Install systemd service:
   sudo cp ${serviceFile} /etc/systemd/system/vunven-deploy.service
   sudo systemctl daemon-reload && sudo systemctl enable --now vunven-deploy

4. Test the flow:
   - Create a PR on GitHub
   - CI should run automatically
   - Merge PR → Deploy webhook triggers

📝 Important files:
   - Deploy webhook: ${projectDir}/scripts/deploy-webhook.js
   - Rollback script: ${projectDir}/scripts/rollback.js
   - Service logs: journalctl -u vunven-deploy -f

🔐 Your DEPLOY_SECRET (save this!):
   ${deploySecret}
`, CYAN);
}

main().catch(err => {
  log(`\n❌ Error: ${err.message}`, RED);
  process.exit(1);
});
