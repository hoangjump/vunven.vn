#!/usr/bin/env node
// ================================================
// VunVen Quick Rollback (Node.js)
// Usage:
//   node scripts/rollback.js              → rollback to last good commit
//   node scripts/rollback.js abc1234      → rollback to specific commit
//   node scripts/rollback.js --yes        → skip confirmation
// ================================================

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const DEPLOY_DIR = path.resolve(__dirname, '..');
const LAST_GOOD_FILE = path.join(DEPLOY_DIR, '.last-good-commit');

// ===== COLORS =====
const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const NC = '\x1b[0m';

// ===== HELPERS =====
function run(cmd) {
  try {
    return execSync(cmd, { cwd: DEPLOY_DIR, encoding: 'utf8' }).trim();
  } catch (err) {
    return null;
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

// ===== MAIN =====
async function main() {
  const args = process.argv.slice(2);
  const skipConfirm = args.includes('--yes') || args.includes('-y');
  const commitArg = args.find(a => !a.startsWith('-'));

  console.log(`${YELLOW}⏪ VunVen Rollback${NC}`);
  console.log('================================');

  // Determine target commit
  let target;
  if (commitArg) {
    target = commitArg;
    console.log(`Rolling back to specified commit: ${YELLOW}${target}${NC}`);
  } else if (fs.existsSync(LAST_GOOD_FILE)) {
    target = fs.readFileSync(LAST_GOOD_FILE, 'utf8').trim();
    console.log(`Rolling back to last good commit: ${YELLOW}${target}${NC}`);
  } else {
    console.log(`${RED}❌ No target commit specified and no .last-good-commit found${NC}\n`);
    console.log(`Usage: node ${path.basename(__filename)} [commit_hash] [--yes]\n`);
    console.log('Recent commits:');
    console.log(run('git log --oneline -10') || '(no commits)');
    process.exit(1);
  }

  // Show info
  const currentHead = run('git log --oneline -1');
  const targetInfo = run(`git log --oneline -1 ${target}`);

  if (!targetInfo) {
    console.log(`${RED}❌ Commit ${target} not found${NC}`);
    process.exit(1);
  }

  console.log(`\nCurrent HEAD: ${currentHead}`);
  console.log(`Target:       ${targetInfo}`);

  // Confirm
  if (!skipConfirm) {
    const answer = await ask('\nProceed with rollback? (y/N) ');
    if (answer !== 'y') {
      console.log('Cancelled.');
      process.exit(0);
    }
  }

  // Step 1: Reset to target (avoids detached HEAD)
  console.log(`\n${YELLOW}Step 1/3: Reset to target commit${NC}`);
  const resetResult = run(`git reset --hard ${target}`);
  if (!resetResult) {
    console.log(`${RED}❌ git reset failed${NC}`);
    process.exit(1);
  }
  console.log(`  → ${resetResult}`);

  // Step 2: Rebuild
  console.log(`\n${YELLOW}Step 2/3: Rebuild containers${NC}`);
  try {
    execSync('docker-compose build backend frontend admin staff events', {
      cwd: DEPLOY_DIR,
      stdio: 'inherit',
    });
  } catch {
    console.log(`${RED}❌ Build failed${NC}`);
    process.exit(1);
  }

  // Step 3: Restart
  console.log(`\n${YELLOW}Step 3/3: Restart services${NC}`);
  try {
    execSync('docker-compose up -d backend frontend admin staff events', {
      cwd: DEPLOY_DIR,
      stdio: 'inherit',
    });
  } catch {
    console.log(`${RED}❌ Restart failed${NC}`);
    process.exit(1);
  }

  // Verify
  console.log(`\n${YELLOW}Verifying...${NC}`);
  await new Promise(r => setTimeout(r, 5000));

  try {
    execSync('curl -sf http://localhost:3000/api/v1/health', { timeout: 5000 });
    console.log(`\n${GREEN}✅ Rollback successful!${NC}`);
    console.log(`Now at: ${run('git rev-parse --short HEAD')}`);
  } catch {
    console.log(`\n${RED}❌ Health check failed after rollback!${NC}`);
    console.log('Check logs: docker logs cashback_backend --tail 50');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`${RED}❌ Error: ${err.message}${NC}`);
  process.exit(1);
});
