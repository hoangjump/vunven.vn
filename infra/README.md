# VunVen Infrastructure — 2-Server Setup

## Architecture Overview

```
┌─────────────────────────────────────┐     ┌─────────────────────────────────────────┐
│         SERVER 1 (API Only)         │     │         SERVER 2 (DB + API + Backup)     │
│                                     │     │                                          │
│  ┌─────────┐  ┌──────────┐         │     │  ┌─────────┐  ┌──────────┐              │
│  │ Backend │  │ Frontend │         │     │  │ Backend │  │ Frontend │              │
│  │ :3000   │  │ :3001    │         │     │  │ :3000   │  │ :3001    │              │
│  └────┬────┘  └──────────┘         │     │  └────┬────┘  └──────────┘              │
│       │                             │     │       │                                  │
│  ┌────┴────┐                        │     │  ┌────┴────┐  ┌────────────┐            │
│  │  Redis  │                        │     │  │  Redis  │  │ PostgreSQL │            │
│  │ :6379   │                        │     │  │ :6379   │  │ :5432      │            │
│  └─────────┘                        │     │  └─────────┘  └─────┬──────┘            │
│                                     │     │                      │                   │
│  DB_HOST ──────────────────────────────────────────────────────►│                   │
│                                     │     │               ┌──────┴──────┐            │
│                                     │     │               │   Backup    │            │
│                                     │     │               │ (every 6h)  │            │
│                                     │     │               │  → R2       │            │
│                                     │     │               └─────────────┘            │
└─────────────────────────────────────┘     └──────────────────────────────────────────┘
```

## Directory Structure

```
infra/
├── README.md                    # This file
├── server1/
│   ├── docker-compose.yml       # API-only server (no PostgreSQL)
│   └── .env.example             # Environment template for Server 1
├── server2/
│   ├── docker-compose.yml       # DB + API + Backup server
│   ├── .env.example             # Environment template for Server 2
│   ├── backup/
│   │   ├── Dockerfile           # Alpine + pg_client + rclone
│   │   ├── backup.sh            # Backup script (pg_dump → gzip → R2)
│   │   ├── crontab              # Every 6 hours schedule
│   │   └── rclone.conf.template # R2 config template
│   └── postgres/
│       └── pg_hba_custom.conf   # Allow Server 1 IP access
└── scripts/
    ├── deploy.sh                # Deploy (git pull + build + up)
    ├── backup-now.sh            # Manual backup trigger
    ├── restore.sh               # Restore from R2 backup
    └── check-backup-logs.sh     # View backup logs
```

## Quick Start

### 1. Clone repo on both servers

```bash
git clone <repo-url> /opt/vunven
cd /opt/vunven
```

### 2. Setup Server 2 (DB server) FIRST

```bash
cd /opt/vunven/infra/server2
cp .env.example .env
# Edit .env with real values (DB credentials, R2 keys, Server 1 IP)
nano .env

docker compose up -d
```

### 3. Setup Server 1 (API server)

```bash
cd /opt/vunven/infra/server1
cp .env.example .env
# Edit .env — set DB_HOST to Server 2's IP
nano .env

docker compose up -d
```

### 4. Verify

```bash
# On Server 1
curl http://localhost:3000/api/v1/health

# On Server 2
curl http://localhost:3000/api/v1/health
docker logs vunven_backup_cron --tail 20
```

## Deployment

```bash
# Deploy on either server
cd /opt/vunven
./infra/scripts/deploy.sh
```

## Backup & Restore

```bash
# Manual backup (Server 2 only)
./infra/scripts/backup-now.sh

# Check backup logs
./infra/scripts/check-backup-logs.sh

# Restore from R2
./infra/scripts/restore.sh vunven_platform_20240101_020000.sql.gz
```

## Security Notes

- PostgreSQL is only accessible from:
  - Docker internal network (Server 2's backend)
  - Server 1's IP (via `pg_hba_custom.conf`)
- Redis is bound to `127.0.0.1` on both servers (not exposed externally)
- All secrets are in `.env` files (never committed to git)
- R2 backup credentials are isolated to the backup container

## Environment Variables

See `.env.example` in each server directory for the full list. Key differences:

| Variable | Server 1 | Server 2 |
|----------|----------|----------|
| `DB_HOST` | Server 2's IP | `postgres` (docker internal) |
| `SERVER1_IP` | N/A | Required (for pg_hba) |
| R2 backup vars | N/A | Required |

## Firewall Rules

### Server 1
- Inbound: 80, 443 (web), 22 (SSH)
- Outbound: Server 2:5432 (PostgreSQL)

### Server 2
- Inbound: 80, 443 (web), 22 (SSH), 5432 from Server 1 IP only
- Outbound: Cloudflare R2 (backup uploads)

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Server 1 can't connect to DB | Check `DB_HOST` in .env, verify firewall allows 5432 from Server 1 |
| Backup fails | Check R2 credentials, run `./infra/scripts/check-backup-logs.sh` |
| Container won't start | Check logs: `docker compose logs <service>` |
| PostgreSQL rejects Server 1 | Verify `SERVER1_IP` in Server 2's .env, restart postgres |
