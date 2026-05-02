#!/bin/bash

# Cashback Platform - Development Setup Script
# Run this script to set up the development environment

set -e

echo "🚀 Setting up Cashback Platform..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Docker and Docker Compose are installed${NC}"

# Create .env files if they don't exist
echo -e "${YELLOW}📝 Setting up environment files...${NC}"

if [ ! -f ./backend/.env ]; then
    cp ./backend/.env.example ./backend/.env
    echo -e "${GREEN}✅ Created backend/.env${NC}"
else
    echo -e "${YELLOW}⚠️  backend/.env already exists, skipping...${NC}"
fi

if [ ! -f ./frontend/.env ]; then
    cp ./frontend/.env.example ./frontend/.env
    echo -e "${GREEN}✅ Created frontend/.env${NC}"
else
    echo -e "${YELLOW}⚠️  frontend/.env already exists, skipping...${NC}"
fi

# Build and start containers
echo -e "${YELLOW}🐳 Building and starting Docker containers...${NC}"
docker-compose up -d --build postgres redis

# Wait for PostgreSQL to be ready
echo -e "${YELLOW}⏳ Waiting for PostgreSQL to be ready...${NC}"
sleep 10

# Run migrations
echo -e "${YELLOW}🗄️  Running database migrations...${NC}"
docker exec -i cashback_postgres psql -U postgres -d cashback_platform < ./database/migrations/001_initial_schema.sql
echo -e "${GREEN}✅ Migrations completed${NC}"

# Run seed data
echo -e "${YELLOW}🌱 Seeding database...${NC}"
docker exec -i cashback_postgres psql -U postgres -d cashback_platform < ./database/seeds/001_seed_data.sql
echo -e "${GREEN}✅ Database seeded${NC}"

# Install dependencies for local development
echo -e "${YELLOW}📦 Installing dependencies...${NC}"

cd backend && npm install && cd ..
cd frontend && npm install && cd ..

echo -e "${GREEN}✅ Dependencies installed${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}🎉 Setup completed successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "To start development:"
echo ""
echo "  1. Start backend:  cd backend && npm run start:dev"
echo "  2. Start frontend: cd frontend && npm run dev"
echo ""
echo "Or use Docker Compose:"
echo ""
echo "  docker-compose up"
echo ""
echo "Access the application:"
echo ""
echo "  - Frontend: http://localhost:3001"
echo "  - Backend API: http://localhost:3000/api"
echo ""
echo "Default admin account:"
echo ""
echo "  - Email: admin@cashback.vn"
echo "  - Password: admin123456"
echo ""
