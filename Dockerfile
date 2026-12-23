# =====================================================================
#  Production Dockerfile — Tryout App (Next.js 16 + Prisma 7 Standalone)
#  Ultra-lightweight runtime for 2 vCPU / 2 GB RAM VPS (Dokploy / Docker)
# =====================================================================

FROM node:22-bookworm-slim AS base
RUN apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------------
# 1. Install dependencies (+ postinstall: prisma generate)
# ---------------------------------------------------------------------
FROM base AS deps
WORKDIR /app

# Dummy URL khusus tahap install/generate (runtime tetap memakai Env Dokploy)
ENV DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tryout_build"

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --no-audit --no-fund

# ---------------------------------------------------------------------
# 2. Build Next.js standalone bundle (+ optional schema sync if DIRECT_URL build-arg is set)
# ---------------------------------------------------------------------
FROM base AS builder
WORKDIR /app

ARG DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tryout_build"
ARG DIRECT_URL=""
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_APP_URL

ENV DATABASE_URL=${DATABASE_URL}
ENV DIRECT_URL=${DIRECT_URL}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
# Batas memori build aman untuk VPS 2 GB RAM + Swap
ENV NODE_OPTIONS="--max-old-space-size=2560"

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate \
  && if [ -n "$DIRECT_URL" ]; then npx prisma db push; fi \
  && npm run build

# ---------------------------------------------------------------------
# 3. Pure Standalone Production Runner (Tanpa Prisma CLI ~150MB+, boot < 1s)
# ---------------------------------------------------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV AUTH_TRUST_HOST=true
ENV HOME=/home/nextjs
ENV STORAGE_LOCAL_DIR=/app/storage_uploads
# Jaga pemakaian heap V8 tetap ramping & responsif di VPS 2 GB RAM
ENV NODE_OPTIONS="--max-old-space-size=768"

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs --home /home/nextjs nextjs \
  && mkdir -p /app/storage_uploads/modules /app/storage_uploads/banners /app/storage_uploads/proofs \
  && chown -R nextjs:nodejs /app/storage_uploads

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
