#!/bin/sh
set -e

echo "🏗️  TenantFlow Development Setup"
echo "================================="
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
  echo "❌ Docker is not running. Please start Docker and try again."
  exit 1
fi

echo "📦 Step 1: Building and starting containers..."
docker compose up -d --build

echo ""
echo "⏳ Step 2: Waiting for database to be healthy..."
sleep 3

# Wait for postgres to be ready
MAX_RETRIES=30
RETRY_COUNT=0
until docker compose exec -T postgres pg_isready -U tenantflow -d tenantflow_db > /dev/null 2>&1; do
  RETRY_COUNT=$((RETRY_COUNT + 1))
  if [ $RETRY_COUNT -ge $MAX_RETRIES ]; then
    echo "❌ Database failed to start after $MAX_RETRIES attempts"
    exit 1
  fi
  echo "  Database not ready yet, waiting... ($RETRY_COUNT/$MAX_RETRIES)"
  sleep 2
done
echo "✅ Database is ready!"

echo ""
echo "📊 Step 3: Running database migrations..."
docker compose exec -T api npx prisma migrate deploy

echo ""
echo "🌱 Step 4: Seeding database..."
docker compose exec -T api npx ts-node prisma/seed.ts

echo ""
echo "============================================"
echo "✅ TenantFlow is ready!"
echo "============================================"
echo ""
echo "🌐 Frontend:  http://localhost:3000"
echo "🔧 API:       http://localhost:3001"
echo "📊 Database:  localhost:5433"
echo "💾 Redis:     localhost:6380"
echo ""
echo "Default login credentials:"
echo "  Email:    alice@acme.com"
echo "  Password: password123"
echo ""
echo "Useful commands:"
echo "  docker compose logs -f     # View logs"
echo "  docker compose down        # Stop services"
echo "  npm run docker:seed        # Re-seed database"
echo ""
