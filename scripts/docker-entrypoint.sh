#!/bin/sh
set -e

echo "🚀 TenantFlow API Starting..."

# Wait for database to be ready (extra safety beyond healthcheck)
echo "⏳ Waiting for database connection..."
until npx prisma db push --skip-generate 2>/dev/null; do
  echo "Database not ready, retrying in 2 seconds..."
  sleep 2
done

echo "✅ Database connected!"

# Run migrations
echo "📦 Running database migrations..."
npx prisma migrate deploy

# Generate Prisma client (in case schema changed)
echo "🔧 Generating Prisma client..."
npx prisma generate

echo "✅ Database setup complete!"

# Start the application
echo "🎯 Starting NestJS server..."
exec npm run dev
