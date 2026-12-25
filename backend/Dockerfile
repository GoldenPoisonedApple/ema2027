# ---------------------------------
# Base Stage: 開発・本番の共通のイメージ
# ---------------------------------
FROM rust:1.100-slim-bookworm AS base
WORKDIR /app

# 必要なシステムパッケージのインストール
# - pkg-config, libssl-dev: Rustのコンパイルに必要
# - mold, clang: 高速なリンカー(任意だが推奨)
# bookworm のセキュリティ更新を取り込み（スキャナの libssl / perl 等の CVE を減らす）
# --no-install-recommends: 不要なパッケージをインストールしない Dockerfileでは標準 サイズを減らしアタック面を軽減
RUN apt-get update && apt-get install -y --no-install-recommends \
	pkg-config \
	libssl-dev \
	mold \
	clang \
	&& rm -rf /var/lib/apt/lists/*

# 高速なリンカーを使用
ENV RUSTFLAGS="-C link-arg=-fuse-ld=mold"
# 高速なコンパイラを使用
ENV CC=clang

# cargo-chef: ビルドキャッシュ最適化用
# --locked: Cargo.lockを使用、依存関係を勝手に更新しない
RUN cargo install --locked cargo-chef

# ---------------------------------------------------
# Planner Stage: 依存関係計算
# ---------------------------------------------------
FROM base AS planner
# ソースコードコピー
COPY . .
# 依存関係の情報のみ抽出: recipe.json
RUN cargo chef prepare --recipe-path recipe.json


# ---------------------------------
# Development Stage: 開発用イメージ
# ---------------------------------
FROM base AS dev
WORKDIR /app

# 開発に必要なツールのインストール
RUN apt-get update && apt-get install -y --no-install-recommends \
	curl \
	git \
	make \
	&& rm -rf /var/lib/apt/lists/*

# フォーマットと静的解析のツールをインストール
RUN rustup component add rustfmt clippy

# セキュリティとか色々便利なやつ
RUN cargo install --locked cargo-deny cargo-watch

# # SQLx CLI: データベースマイグレーション用
RUN cargo install --locked sqlx-cli --no-default-features --features postgres

# 依存関係取得
COPY --from=planner /app/recipe.json recipe.json
# 依存関係ビルド
RUN cargo chef cook --recipe-path recipe.json

# ポート公開
EXPOSE 8080

# ソースコードはホストからバインドマウントすることを想定
# ホットリロードで起動
# 初回起動時にテーブルが無いとコンパイルエラーとなるのを防ぐために先に sqlx migrate run を実行
CMD ["sh", "-c", "sqlx migrate run && cargo watch -x run"]

# ---------------------------------------------------
# Builder Stage: 本番用ビルド
# ---------------------------------------------------
FROM base AS builder

# 依存関係取得
COPY --from=planner /app/recipe.json recipe.json
# 依存関係のみをビルド: 本番用
RUN cargo chef cook --release --recipe-path recipe.json

# ソースコードコピー
COPY . .

# ビルド時はDBにアクセスできないためオフラインモード
ENV SQLX_OFFLINE=true
# 本番ビルド
RUN cargo build --release


# ---------------------------------
# Production Stage: 本番用ランタイム
# ---------------------------------
FROM debian:bookworm-slim AS prod
WORKDIR /app

# 実行時に必要な SSL ライブラリ等のみインストール
RUN apt-get update && apt-get install -y --no-install-recommends \
	ca-certificates \
	curl \
	libssl3 \
	&& rm -rf /var/lib/apt/lists/*

# 非rootユーザー作成
RUN useradd -m appuser

# ビルドステージからバイナリだけをコピー
COPY --chown=appuser:appuser --from=builder /app/target/release/server /usr/local/bin/server

# 実行ユーザーを切り替え
USER appuser

# ポート公開
EXPOSE 8080

CMD ["server"]