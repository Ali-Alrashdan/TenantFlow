#!/bin/sh
set -e

echo "🌱 TenantFlow Database Seeding"
echo "=============================="

# Run seed script inside the API container
docker compose exec api npx ts-node prisma/seed.ts

echo ""
echo "✅ Seeding complete!"
echo ""
echo "Default login credentials:"
echo "  Email: alice@acme.com"
echo "  Password: password123"
