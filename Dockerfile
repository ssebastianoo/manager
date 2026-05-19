# Stage 1: Build the SvelteKit application
FROM oven/bun:1-alpine AS builder

WORKDIR /app

# Copy lockfile and package dependencies
COPY package.json bun.lock ./

# Install all dependencies (including devDependencies)
# Use --ignore-scripts to skip compiling native modules like better-sqlite3 (unused since we use Postgres)
RUN bun install --frozen-lockfile --ignore-scripts

# Copy the rest of the application files
COPY . .

# Build the production server
# Provide a dummy DATABASE_URL at build time to pass the top-level existence check in index.ts
RUN DATABASE_URL=postgres://dummy:dummy@localhost:5432/dummy bun run build

# Stage 2: Create runtime runner image
FROM oven/bun:1-alpine AS runner

WORKDIR /app

# Copy production artifacts
COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json /app/bun.lock ./
COPY --from=builder /app/drizzle ./drizzle
COPY --from=builder /app/scripts ./scripts

# Install all dependencies
RUN bun install --frozen-lockfile --ignore-scripts

# Make entrypoint script executable
RUN chmod +x /app/scripts/entrypoint.sh

# Environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

EXPOSE 3000

# Run SvelteKit web application using entrypoint orchestrator
ENTRYPOINT ["/app/scripts/entrypoint.sh"]
