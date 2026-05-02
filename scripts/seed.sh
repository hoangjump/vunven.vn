#!/bin/bash

# Cashback Platform - Database Seed Script

set -e

echo "🌱 Seeding database..."

# Configuration
DB_HOST=${DATABASE_HOST:-localhost}
DB_PORT=${DATABASE_PORT:-5432}
DB_USER=${DATABASE_USERNAME:-postgres}
DB_PASS=${DATABASE_PASSWORD:-postgres}
DB_NAME=${DATABASE_NAME:-cashback_platform}

SEEDS_DIR="./database/seeds"

# Export password for psql
export PGPASSWORD=$DB_PASS

# Run all seed files in order
for seed in $(ls -1 $SEEDS_DIR/*.sql | sort); do
    echo "Running seed: $seed"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $seed
    echo "✅ Completed: $seed"
done

echo "🎉 Database seeding completed successfully!"
