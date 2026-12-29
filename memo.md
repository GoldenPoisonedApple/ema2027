# ToDO
HomeのYoutubeのdiscription がデフォルトになってるので、手動で

羊のセリフ秒数もっと長くていい
全体的にスマホのレイアウト微妙
新年あけましておめでとうございます　は１行であるべき
取り下げるを取り消すにして改行を防ぐ

全体的に文字がデカい
Twitterを参考にさせる

タップしたら裏返せるってのがわからないから、最初に裏返すアニメーションあってもいいかも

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


# フロント
SSRF: Server-Side Request Forgery: 攻撃者がサーバーに任意のクエリを送らせるやつ の対策
ループバック、localhost、169.254.169.254、[::1]、[::ffff:127.0.0.1] は null、ftp: と空文字は 400、公開 URL は OGP を返す
src/infrastructure/ogp/isPublicHost.ts
代表的な対策は
- URLスキームを https のみに限定する
- localhost やプライベートIPへのアクセスを禁止する
- DNS Rebinding を考慮して接続先IPを検証する
- リダイレクト先も検証する
- 許可したドメインのみアクセスする（Allow List）


DNS Rebinding: DNSで安全と判定したドメインが、接続時には別のIPを指すように切り替えられるやつ
対策はできてない
代表的な対策は
- 名前ではなく、解決したIPアドレスに対して接続する。
- 接続先IPがプライベートアドレスやループバックアドレスでないことを確認する。
- リダイレクト先についても同様の検証を行う。
- 可能であれば許可したドメインのみアクセスする（Allow List）。


1. クライアント IP の取り方
問題
ブラウザやクライアントが 任意の X-Forwarded-For を付けられる経路だと、表示上の IP を毎回変えて制限をすり抜けられる。Cloudflare Tunnel 利用時、本当の閲覧者 IP は通常 CF-Connecting-IP に載る。X-Forwarded-For は経路や設定次第で信用しづらい。
~> src/infrastructure/clientIp.ts で IP を一本化し、createEmaRepository からバックエンドへ渡す forwardedFor に使う。

2. /api/ogp は 認証なし で、1 回あたり 最大約 15 秒・最大 1MB の外向き HTTP が走る
ogpApiRateLimit.ts で IP あたり 60 秒に 6 回まで

3. ヘッダー
- X-Content-Type-Options: nosniff: ブラウザに「宣言された Content-Type 以外の解釈（スニッフィング）をするな」と指示。自サイトの HTML/JSON 配信では 想定外の実行コンテキストを減らす補助。
- Referrer-Policy: strict-origin-when-cross-origin: 同一オリジンでは URL 付き Referer を送り、クロスオリジンではオリジンだけ（HTTPS→HTTP では送らない等）。外部リンクや OGP 周りで パスやクエリの不要な漏えいを抑える。
- X-Frame-Options: DENY（レガシーだが互換のため併記）: このページを 他サイトの iframe に載せない（クリックジャック対策）。
- Content-Security-Policy: frame-ancestors 'none': CSP 版の 埋め込み禁止。対応ブラウザではこちらが効く。X-Frame-Options と二重は「古い／新しい UA どちらでも埋め込みを止めたい」ため。
