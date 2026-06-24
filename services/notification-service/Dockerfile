# --- Base Stage: Install pnpm once ---
FROM node:23-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.5 --activate
WORKDIR /app


# --- Builder Stage ---
FROM base AS builder
# Copy lockfile first to leverage Docker cache
COPY pnpm-lock.yaml package.json .npmrc ./
# Install ALL dependencies (including devDeps for building)
RUN pnpm install --frozen-lockfile

# Copy source and build
COPY . .
RUN pnpm run build

# --- Production Stage ---
FROM node:23-alpine AS production
WORKDIR /app
ENV NODE_ENV=production

# Re-enable pnpm in the final stage
RUN corepack enable && \
  corepack prepare pnpm@9.15.5 --activate

COPY pnpm-lock.yaml package.json ./

# Install ONLY production dependencies
RUN pnpm install --prod --frozen-lockfile  && pnpm store prune

# Copy build artifacts from builder
COPY --from=builder /app/dist ./dist

# Security: Run as non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3005

# Healthcheck using wget (Standard in Alpine)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3005/api/health || exit 1

CMD ["node", "dist/main"]