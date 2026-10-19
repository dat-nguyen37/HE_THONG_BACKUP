#!/bin/bash
set -e

# Container khởi động bằng root chỉ để chuẩn bị thư mục ghi được (volume cũ có thể thuộc root),
# sau đó hạ quyền xuống user "node" — tiến trình app không chạy bằng root.
if [ "$(id -u)" = "0" ]; then
  APP_DIRS="${BACKUP_DIR:-/usr/src/app/backups} /usr/src/app/temp_restores"
  for dir in $APP_DIRS; do
    mkdir -p "$dir"
    chown -R node:node "$dir"
  done
  echo "Starting the app as user node..."
  exec setpriv --reuid=node --regid=node --init-groups npm run start
fi

# Start the application
echo "Starting the app..."
exec npm run start
