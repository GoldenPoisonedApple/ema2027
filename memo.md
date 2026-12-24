# ToDO
devcontainer
git init
ノートPC環境整備 ダウンロードしとく









healthchackつけたいね
本当はSSRとかCSRやりたい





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
  sh -c "npx create-next-app@latest . --ts --eslint --app --no-tailwind --use-pnpm --yes"
# backendはrust-devから
```
pnpmを採用
ディスク使用量が少なくなるし、モノレポとの相性がいいらしい(npmがプロジェクト毎に依存パッケージを配置するのに対し、pnpmはリンクで共有するため)
あと依存関係のチェックが幻覚になるらしい


https://nextjs.org/docs/app/getting-started/deploying
next.config.ts
- output: "standalone": 必要なランタイムファイルと依存関係のみを含んだ最小限の本番対応 Docker イメージを生成
  Next.js自体がHTTPサーバとして動作するため、nginx不要に
- output: "export": 静的サイトとしてビルドするモード、nginxなどは必要


Dockerfile参照
https://github.com/vercel/next.js/tree/canary/examples/with-docker


