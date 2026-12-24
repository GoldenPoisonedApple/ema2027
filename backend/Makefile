# ドキュメントを生成してブラウザで開く
.PHONY: docs
docs:
	cargo doc --all-features --open

# --all: ワークスペース全体
.PHONY: format
format:
	cargo fmt --all

# --all-features: すべての機能をテスト
.PHONY: lint
lint:
	cargo clippy --all-targets -- --deny warnings

# --allow-dirty: コミットしてなくてもいい
# --allow-no-vcs: バージョン管理システムがなくてもいい
.PHONY: lint-fix
lint-fix:
	cargo clippy --all-targets --all-features --fix --allow-dirty --allow-no-vcs

.PHONY : test
test:
	cargo test --workspace --all-targets


# advisories: 脆弱性チェック
# licenses: ライセンスチェック
# bans: 禁止チェック
# sources: 依存元チェック
.PHONY: check
check:
	$(MAKE) format
	$(MAKE) lint
	$(MAKE) test
	cargo deny check


# チェック
.PHONY: ci
ci:
	$(MAKE) lint
	$(MAKE) test
	cargo fmt --all -- --check


# ------------------------------
# Migration
# ------------------------------
# マイグレーションファイルの作成
# 使用法: make migrate-add NAME=create_users_table
migrate-add:
	sqlx migrate add -r $(NAME)

# マイグレーションの適用
migrate:
	sqlx migrate run

# マイグレーションの取り消し
migrate-revert:
	sqlx migrate revert

# マイグレーション状態の確認
migrate-info:
	sqlx migrate info


# ------------------------------
# OpenAPI
# ------------------------------
# JSONファイル生成
.PHONY: generate-openapi
generate-openapi:
	cargo run --bin generate_openapi > /schema/openapi.json


# ---------------------------
# アプリケーション関連
# ---------------------------

.PHONY: run
run:
	cargo run --release
