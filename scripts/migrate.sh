#!/bin/bash

# Cashback Platform - Database Migration Script

set -e

echo "🗄️ Running database migrations..."

# Configuration
DB_HOST=${DATABASE_HOST:-localhost}
DB_PORT=${DATABASE_PORT:-5432}
DB_USER=${DATABASE_USERNAME:-postgres}
DB_PASS=${DATABASE_PASSWORD:-postgres}
DB_NAME=${DATABASE_NAME:-cashback_platform}

MIGRATIONS_DIR="./database/migrations"

# Export password for psql
export PGPASSWORD=$DB_PASS

# Run all migration files in order
for migration in $(ls -1 $MIGRATIONS_DIR/*.sql | sort); do
    echo "Running migration: $migration"
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $migration
    echo "✅ Completed: $migration"
done

echo "🎉 All migrations completed successfully!"
