# ==========================================
# Multi-Stage Dockerfile for PROSHIKHON API
# ==========================================

# 1. Dependency & Build Stage
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Install build essentials for native packages (bcrypt)
RUN apk add --no-cache python3 make g++

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

# Generate Prisma Client & compile TypeScript
RUN npx prisma generate
RUN npm run build

# Prune development dependencies
RUN npm prune --production

# 2. Production Stage
FROM node:20-alpine AS production

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=4000

# Install runtime tools
RUN apk add --no-cache dumb-init curl

# Copy production dependencies and built output
COPY --chown=node:node --from=builder /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=builder /usr/src/app/dist ./dist
COPY --chown=node:node --from=builder /usr/src/app/prisma ./prisma
COPY --chown=node:node --from=builder /usr/src/app/package.json ./package.json

# Use non-root container user for security
USER node

EXPOSE 4000

# Dumb-init ensures proper signal handling (SIGTERM, SIGINT) for graceful shutdown
ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "dist/src/main.js"]
