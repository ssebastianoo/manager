#!/bin/sh
set -e

echo "Starting container entrypoint script..."

# 1. Wait for database readiness
bun scripts/wait-for-db.ts

# 2. Run migrations
echo "Running database migrations..."
bun scripts/migrate.ts

# 3. Start SvelteKit server
echo "Starting SvelteKit application server..."
exec bun build/index.js
