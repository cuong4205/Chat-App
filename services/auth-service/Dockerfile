# --- Builder Stage ---
FROM node:20-alpine AS builder
WORKDIR /app

# Install pnpm
RUN npm install -g pnpm

# Use pnpm fetch to cache dependencies based on lockfile
COPY pnpm-lock.yaml ./
RUN pnpm fetch

# Copy source and install
COPY . .
RUN pnpm install --offline

# Build the application
RUN pnpm run build

# --- Production Stage ---
FROM node:20-alpine AS production
WORKDIR /app
ENV NODE_ENV=production

RUN npm install -g pnpm

# Copy only what is needed for production install
COPY package*.json pnpm-lock.yaml ./

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy build artifacts from builder
COPY --from=builder /app/dist ./dist

# Security: Run as non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3003

# Healthcheck (Using wget as it's standard in alpine)
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD wget -qO- http://localhost:3003/health || exit 1

CMD ["node", "dist/main"]