#!/bin/sh
set -e

echo "🚀 TramFast - Starting..."

# Run migrations and seed if needed
if [ ! -f /app/data/init.done ]; then
  echo "📦 Initializing database..."
  mkdir -p /app/data
  cp -n /app/prisma/dev.db /app/data/dev.db 2>/dev/null || true
  export DATABASE_URL="file:/app/data/dev.db"
  bunx prisma db push --skip-generate 2>/dev/null || true
  bunx prisma db seed 2>/dev/null || true
  touch /app/data/init.done
  echo "✅ Database initialized"
fi

export DATABASE_URL="file:/app/data/dev.db"

# Rewrite Prisma DB path to persistent volume
if command -v sed >/dev/null 2>&1; then
  find /app -name "schema.prisma" -exec sed -i 's|file:./dev.db|file:/app/data/dev.db|g' {} \; 2>/dev/null || true
fi

echo "🎯 Starting TramFast server..."
exec "$@"
