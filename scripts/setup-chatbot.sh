#!/bin/bash
# Setup script for Chatbot Integration (Facebook Messenger & Telegram)
# Run this after basic setup is complete

set -e

echo "=========================================="
echo "🤖 Chatbot Integration Setup"
echo "=========================================="

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if docker is running
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker is not running. Please start Docker first.${NC}"
    exit 1
fi

# Check if postgres container is running
if ! docker ps | grep -q cashback_postgres; then
    echo -e "${RED}❌ PostgreSQL container is not running.${NC}"
    echo "Run: docker-compose up -d postgres"
    exit 1
fi

echo ""
echo -e "${YELLOW}📦 Step 1: Running Chatbot Migration...${NC}"

# Run migration
docker exec -i cashback_postgres psql -U postgres -d cashback_platform < database/migrations/014_chatbot_system.sql

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Migration completed successfully${NC}"
else
    echo -e "${YELLOW}⚠️ Migration may have already been applied${NC}"
fi

echo ""
echo -e "${YELLOW}🔧 Step 2: Configure Environment Variables${NC}"
echo ""
echo "Add the following to your .env file or docker-compose.yml:"
echo ""
echo "# Facebook Messenger Bot"
echo "FACEBOOK_APP_ID=your-facebook-app-id"
echo "FACEBOOK_APP_SECRET=your-facebook-app-secret"
echo "FACEBOOK_PAGE_ACCESS_TOKEN=your-page-access-token"
echo "MESSENGER_VERIFY_TOKEN=hoantien_messenger_verify_2024"
echo ""
echo "# Telegram Bot"
echo "TELEGRAM_BOT_TOKEN=your-telegram-bot-token"
echo "TELEGRAM_BOT_USERNAME=VunVenBot"
echo ""

echo -e "${YELLOW}📱 Step 3: Setup Instructions${NC}"
echo ""
echo "=== FACEBOOK MESSENGER SETUP ==="
echo "1. Go to https://developers.facebook.com/apps"
echo "2. Create a new app or select existing"
echo "3. Add 'Messenger' product"
echo "4. Generate Page Access Token"
echo "5. Set webhook URL: https://your-domain.com/api/messenger-bot/webhook"
echo "6. Verify token: hoantien_messenger_verify_2024"
echo "7. Subscribe to messages, messaging_postbacks events"
echo ""
echo "=== TELEGRAM BOT SETUP ==="
echo "1. Open Telegram and search for @BotFather"
echo "2. Send /newbot and follow instructions"
echo "3. Copy the bot token"
echo "4. Set webhook: https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-domain.com/api/telegram-bot/webhook"
echo ""

echo -e "${YELLOW}🔄 Step 4: Rebuild Backend${NC}"
echo ""
echo "Run the following commands:"
echo "  docker-compose build backend"
echo "  docker-compose up -d backend"
echo ""

echo -e "${GREEN}=========================================="
echo "✅ Chatbot setup script completed!"
echo "==========================================${NC}"
