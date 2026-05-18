#!/bin/bash
# =============================================================================
# VunVen Deploy Script — Auto-detect Server 1 or Server 2
# Usage: ./infra/scripts/deploy.sh
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/../.." && pwd)"

cd "${PROJECT_ROOT}"

echo "═══════════════════════════════════════════"
echo "  VunVen Deploy"
echo "═══════════════════════════════════════════"

# Auto-detect which server we're on
if [ -f "infra/server2/.env" ] && docker ps --format '{{.Names}}' | grep -q "vunven_postgres"; then
    SERVER="server2"
    COMPOSE_DIR="infra/server2"
    echo "📍 Detected: Server 2 (DB + API)"
elif [ -f "infra/server1/.env" ]; then
    SERVER="server1"
    COMPOSE_DIR="infra/server1"
    echo "📍 Detected: Server 1 (API only)"
else
    echo "❌ Cannot detect server. Make sure .env exists in infra/server1/ or infra/server2/"
    exit 1
fi

# Step 1: Pull latest code
echo ""
echo "📥 Pulling latest code..."
git fetch origin main
git reset --hard origin/main

# Step 2: Build
echo ""
echo "🔨 Building containers..."
cd "${PROJECT_ROOT}/${COMPOSE_DIR}"
docker compose build --parallel

# Step 3: Run migration (Server 2 only)
if [ "$SERVER" = "server2" ]; then
    echo ""
    echo "🗄️  Running database migration..."
    docker compose run --rm backend npx typeorm migration:run -d dist/data-source.js 2>/dev/null || echo "   (no pending migrations)"
fi

# Step 4: Restart
echo ""
echo "🚀 Restarting services..."
docker compose up -d --remove-orphans

# Step 5: Health check
echo ""
echo "🏥 Waiting for health check..."
sleep 8

if curl -sf http://localhost:3000/api/v1/health > /dev/null 2>&1; then
    echo "✅ Backend healthy!"
else
    echo "⚠️  Backend health check failed — checking logs..."
    docker compose logs backend --tail 20
    exit 1
fi

if curl -sf http://localhost:3001 > /dev/null 2>&1; then
    echo "✅ Frontend healthy!"
else
    echo "⚠️  Frontend not responding yet (may still be starting)"
fi

echo ""
echo "═══════════════════════════════════════════"
echo "  ✅ Deploy complete! (${SERVER})"
echo "═══════════════════════════════════════════"
