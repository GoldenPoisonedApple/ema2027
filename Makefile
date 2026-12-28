# Makefile
# PHONY: ファイルではないという指定(ファイルは更新されていないと実行されない): 命令である

# 変数定義 := 即時評価, = 遅延評価(使うときに評価)
COMPOSE_DEV := -f compose.base.yaml -f compose.dev.yaml
COMPOSE_PROD := -f compose.base.yaml -f compose.prod.yaml

# ファイルの所有者を変更
.PHONY: chown
chown:
	sudo chown -R $(shell whoami):$(shell whoami) .

# chrck
.PHONY: check
check:
	docker compose $(COMPOSE_DEV) exec frontend make check
	docker compose $(COMPOSE_DEV) exec backend make check

# ------------------------------
# コンテナ管理
# ------------------------------
# 起動
.PHONY: dev
dev:
	docker compose $(COMPOSE_DEV) up -d --build

# 起動(本番)
.PHONY: prod
prod:
	docker compose $(COMPOSE_PROD) up -d --build

# 停止
.PHONY: down
down:
	docker compose $(COMPOSE_DEV) down

# 稼働状況
.PHONY: ps
ps:
	docker compose $(COMPOSE_DEV) ps

# ログ監視
.PHONY: logs
logs:
	docker compose $(COMPOSE_DEV) logs -f

# ------------------------------
# コンテナ内シェル
# ------------------------------
# Frontendコンテナに入る
.PHONY: frontshell
frontshell:
	docker compose $(COMPOSE_DEV) exec frontend /bin/bash

# Backendコンテナに入る
.PHONY: backshell
backshell:
	docker compose $(COMPOSE_DEV) exec backend /bin/bash

# DBコンテナに入る
.PHONY: dbshell
dbshell:
	docker compose $(COMPOSE_DEV) exec db /bin/bash

# ------------------------------
# OpenAPI
# ------------------------------
# OpenAPI反映
.PHONY: openapi
openapi:
	docker compose $(COMPOSE_DEV) exec backend make generate-openapi
	docker compose $(COMPOSE_DEV) exec frontend make openapi
