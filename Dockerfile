# =====================================================================
#  Production Dockerfile — Tryout App (Next.js 16 + Prisma 7)
#  Optimized for 2 vCPU / 2 GB RAM + Swap VPS (Dokploy / Docker)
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
# 2. Build Next.js standalone bundle
# ---------------------------------------------------------------------
FROM base AS builder
WORKDIR /app

ARG DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tryout_build"
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_APP_URL

ENV DATABASE_URL=${DATABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_APP_URL=${NEXT_PUBLIC_APP_URL}
# Batas memori aman untuk VPS 2 GB RAM + 4 GB Swap
ENV NODE_OPTIONS="--max-old-space-size=2560"

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npx prisma generate \
  && npm run build \
  && mkdir -p /app/public/uploads/modules /app/public/uploads/banners /app/public/uploads/proofs

# ---------------------------------------------------------------------
# 3. Minimal Prisma CLI khusus auto-sync tabel saat startup container
# ---------------------------------------------------------------------
FROM base AS prisma-cli
WORKDIR /prisma-cli
RUN npm init -y > /dev/null 2>&1 \
  && npm install --no-audit --no-fund prisma@7.10.1 dotenv@18.0.10 \
  && npm cache clean --force

# ---------------------------------------------------------------------
# 4. Lightweight Production Runner (~200 MB RAM runtime)
# ---------------------------------------------------------------------
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV AUTH_TRUST_HOST=true
ENV HOME=/home/nextjs
ENV STORAGE_LOCAL_DIR=/app/storage_uploads

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 --ingroup nodejs --home /home/nextjs nextjs \
  && mkdir -p /app/storage_uploads/modules /app/storage_uploads/banners /app/storage_uploads/proofs \
  && chown -R nextjs:nodejs /app/storage_uploads

# Letakkan Prisma CLI di /node_modules agar terpisah bersih dari standalone bundle
COPY --from=prisma-cli /prisma-cli/node_modules /node_modules

COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

CMD ["sh", "-c", "/node_modules/.bin/prisma db push && exec node server.js"]
