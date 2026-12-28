# ToDO
画像URL貼れるようにしたい

自動リリース Webhookで受け取る方法があるらしい

本当はこうしたい
CREATE TABLE users (
    id BIGINT PRIMARY KEY
);

CREATE TABLE kakizome_posts (
    user_id BIGINT PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE best_buy_posts (
    user_id BIGINT PRIMARY KEY
        REFERENCES users(id) ON DELETE CASCADE,
    product_name TEXT NOT NULL,
    product_url TEXT,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);



# 初期化
```bash
# front
# nextjs app
# --app: App Routerを使用
# --yes: 対話無しで作成
docker run --rm \
  -v $(pwd)/frontend:/app \
  -w /app \
  node:26-alpine \
  sh -c "npm install -g pnpm && npx create-next-app@latest . --ts --eslint --app --no-tailwind --use-pnpm --yes"
# backendはrust-devから
```
pnpmを採用
ディスク使用量が少なくなるし、モノレポとの相性がいいらしい(npmがプロジェクト毎に依存パッケージを配置するのに対し、pnpmはリンクで共有するため)
あと依存関係のチェックが厳格になるらしい


https://nextjs.org/docs/app/getting-started/deploying
next.config.ts修正
- output: "standalone": 必要なランタイムファイルと依存関係のみを含んだ最小限の本番対応 Docker イメージを生成
  Next.js自体がHTTPサーバとして動作するため、nginx不要に
- output: "export": 静的サイトとしてビルドするモード、nginxなどは必要


Dockerfile参照
https://github.com/vercel/next.js/tree/canary/examples/with-docker-compose
https://github.com/vercel/next.js/tree/canary/examples/with-docker


Next.jsのデフォルトポートが3000なのでRust側は8080に(HTTPサーバーで良く使われるから、らしい)


# 疎通確認ヨシ！
frontshellから
curl backend:8080

backend
cargo deny init



# バックエンド
tracing-subscriber の features = ["env-filter"] によって RUST_LOG環境変数でログレベルを制御

ドメインは常に不変条件を満たすべきと言うのが一番上にある
ボイラープレートとなるが、DBの変更にも強くなり、DBとドメインの分離が保たれる
APIのDTOと同じ考え方と思えば

ドメインルールはドメインで
サービスルールはサービスで

panicはmainに判断させるべき configではない

レート制限はユースケースの実行条件のためService
ユースケースの公開APIはServiceで、呼んだ結果が成功なら、その操作に必要な条件はすべて満たされているとするべき

utoipa: ハンドラーで明示的なtag指定が無いとモジュールパスをデフォルトタグとする