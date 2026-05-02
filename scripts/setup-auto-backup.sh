#!/bin/bash

# ===========================================
# Setup Auto Backup with macOS launchd
# ===========================================

PLIST_NAME="com.cashback.backup"
PLIST_PATH="$HOME/Library/LaunchAgents/${PLIST_NAME}.plist"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "📦 Setting up auto backup..."
echo "📁 Project: $PROJECT_DIR"

# Create LaunchAgent plist
cat > "$PLIST_PATH" << EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>Label</key>
    <string>${PLIST_NAME}</string>
    <key>ProgramArguments</key>
    <array>
        <string>${PROJECT_DIR}/scripts/backup.sh</string>
    </array>
    <key>StartCalendarInterval</key>
    <dict>
        <key>Hour</key>
        <integer>2</integer>
        <key>Minute</key>
        <integer>0</integer>
    </dict>
    <key>StandardOutPath</key>
    <string>${PROJECT_DIR}/backups/backup.log</string>
    <key>StandardErrorPath</key>
    <string>${PROJECT_DIR}/backups/backup_error.log</string>
    <key>WorkingDirectory</key>
    <string>${PROJECT_DIR}</string>
</dict>
</plist>
EOF

# Load the agent
launchctl unload "$PLIST_PATH" 2>/dev/null
launchctl load "$PLIST_PATH"

echo ""
echo "✅ Auto backup configured!"
echo "⏰ Schedule: Every day at 2:00 AM"
echo "📁 Backups stored in: $PROJECT_DIR/backups/"
echo ""
echo "Commands:"
echo "  - Check status: launchctl list | grep cashback"
echo "  - Run now:      launchctl start $PLIST_NAME"
echo "  - Disable:      launchctl unload $PLIST_PATH"
