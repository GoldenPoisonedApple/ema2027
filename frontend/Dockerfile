# ---------------------------------
# Dev Stage: 開発用イメージ
# ---------------------------------
FROM node:26-slim AS dev
WORKDIR /app

# 依存関係をコピー
COPY package.json pnpm-lock.yaml* ./
# pnpmを使用
RUN npm install -g pnpm
# 依存関係インストール
RUN pnpm install

# OpenAPI
RUN pnpm add -D openapi-typescript

# 開発に必要なツールのインストール
RUN apt-get update && apt-get install -y --no-install-recommends \
	curl \
	make \
	util-linux && \
    rm -rf /var/lib/apt/lists/*

# ソースコードはバインドマウント

# ポート公開
EXPOSE 3000

# 開発者モードで起動
CMD ["pnpm", "dev"]


# ---------------------------------
# Builder Stage: 本番用ビルダー
# ---------------------------------
# ベース
FROM node:26-alpine AS base
# ビルダー
FROM base AS builder
WORKDIR /app

# 依存関係をコピー
COPY package.json pnpm-lock.yaml* ./
# pnpmを使用
RUN npm install -g pnpm
# 依存関係インストール
RUN pnpm install

# ソースコピー
COPY . .

# ビルド
ENV NODE_ENV=production
RUN pnpm build

# ---------------------------------
# Production Stage: 本番用ランタイム
# ---------------------------------
FROM base AS prod
WORKDIR /app

# 本番環境変数
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"


# 非ルートユーザ作成
# Don't run production as root
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# ビルド成果物をコピー
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

RUN mkdir .next
RUN chown nextjs:nodejs .next
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# 非ルートユーザに
USER nextjs

# ポート公開
EXPOSE 3000

# Next.jsのサーバースクリプトを実行
CMD ["node", "server.js"]