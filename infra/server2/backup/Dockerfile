FROM alpine:3.19

# Install PostgreSQL client (for pg_dump) and rclone (for R2 uploads)
RUN apk add --no-cache \
    postgresql15-client \
    rclone \
    bash \
    gzip \
    tzdata \
    curl \
    gettext

# Set timezone
ENV TZ=Asia/Ho_Chi_Minh

# Create directories
RUN mkdir -p /backups /var/log/backup /root/.config/rclone

# Copy scripts and config
COPY backup.sh /usr/local/bin/backup.sh
COPY crontab /etc/crontabs/root
COPY rclone.conf.template /etc/rclone.conf.template

# Make scripts executable
RUN chmod +x /usr/local/bin/backup.sh

# Entrypoint: configure rclone from env vars, then run initial backup + start cron
CMD ["/bin/bash", "-c", "envsubst < /etc/rclone.conf.template > /root/.config/rclone/rclone.conf && echo \"[$(date '+%Y-%m-%d %H:%M:%S')] Backup service started (cron every 6h)\" >> /var/log/backup/backup.log && /usr/local/bin/backup.sh && crond -f -l 2"]
