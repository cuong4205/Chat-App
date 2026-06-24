# --- Stage 1: Build Stage ---
FROM node:23-alpine AS builder

# Enable pnpm via Corepack
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ARG REACT_APP_API_URL=http://localhost/api
ARG REACT_APP_WS_URL=http://localhost

ENV REACT_APP_API_URL=$REACT_APP_API_URL
ENV REACT_APP_WS_URL=$REACT_APP_WS_URL

RUN corepack enable && corepack prepare pnpm@9.15.5 --activate

WORKDIR /app

# Copy lockfile and package.json first for better caching
COPY pnpm-lock.yaml package.json .npmrc ./

# Install dependencies (use --frozen-lockfile for CI-like consistency)
RUN pnpm install --frozen-lockfile

# Copy the rest of the source code and build
COPY . .
RUN pnpm run build

# --- Stage 2: Production Stage ---
FROM nginx:1.25-alpine AS production

# Copy built assets from the builder stage
# Note: Ensure your build output folder is 'dist' (Vite/modern tools) or 'build' (CRA)
COPY --from=builder /app/build /usr/share/nginx/html

# Create NGINX config file using a cleaner heredoc approach
RUN echo $'server { \n\
  listen 3000; \n\
  root /usr/share/nginx/html; \n\
  index index.html; \n\
  location / { try_files $uri $uri/ /index.html; } \n\
  location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff2?)$ { \n\
  expires 1y; \n\
  add_header Cache-Control "public,immutable"; \n\
  } \n\
  }' > /etc/nginx/conf.d/default.conf

EXPOSE 3000

# Healthcheck using wget (standard in alpine)
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000 || exit 1

CMD ["nginx", "-g", "daemon off;"]