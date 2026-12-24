// エクストラクター: コンストラクタみたいなリクエストのたびに実行されるファクトリーのようなもの
// リクエストがハンドラーに到達する前に実行され、必要なデータを抽出・変換してハンドラーに渡す役割を果たす
// Axumが勝手にねじ込んでくれる

use std::net::IpAddr;
use std::str::FromStr;

use axum::{
    extract::FromRequestParts,
    http::{StatusCode, request::Parts},
};
use time::Duration;
use tower_cookies::{Cookie, Cookies};
use uuid::Uuid; // cookieの有効期限用

// ハンドラーで受け取るための型
pub struct AuthUser {
    pub id: Uuid,
}

// 定数定義
const COOKIE_NAME: &str = "ema_user_id";

/// AuthUser用のエクストラクター実装
impl<S> FromRequestParts<S> for AuthUser
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, &'static str);

    /// リクエストのPartsからAuthUserを生成する
    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        // 1. request extensionsからCookiesを取り出す
        // (main.rsでCookieManagerLayerを追加していないとここでpanicする)
        let cookies = parts
            .extensions
            .get::<Cookies>()
            .ok_or((StatusCode::INTERNAL_SERVER_ERROR, "Cookies layer missing"))?;

        // 2. クッキーの確認
        if let Some(cookie) = cookies.get(COOKIE_NAME) {
            // クッキーがある場合: UUIDとしてパースを試みる
            if let Ok(parsed_id) = Uuid::parse_str(cookie.value()) {
                return Ok(AuthUser { id: parsed_id });
            }
        }

        // 3. クッキーがない (または不正) 場合: 新規発行
        let new_id = Uuid::new_v4();
        let mut cookie = Cookie::new(COOKIE_NAME, new_id.to_string());

        // クッキーのセキュリティ設定
        cookie.set_secure(true); // HTTPS通信時のみ送信
        cookie.set_http_only(true); // JavaScriptからアクセス不可 XSS対策
        cookie.set_path("/");
        cookie.set_same_site(tower_cookies::cookie::SameSite::Lax); // クロスサイトリクエスト時のCookieの送信制御 CSRF対策 Strict: 完全拒否 Lax: 一部許可 None: 制限なし
        cookie.set_max_age(Duration::days(365)); // 1年間有効

        // レスポンスヘッダーへの書き込み予約
        cookies.add(cookie);

        Ok(AuthUser { id: new_id })
    }
}

/// クライアントIPアドレス抽出用エクストラクター
pub struct ClientIp(pub Option<IpAddr>);

impl<S> FromRequestParts<S> for ClientIp
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, &'static str);

    /// リクエストのPartsからClientIpを生成する
    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let ip = parts
            .headers
            .get("x-forwarded-for")
            .and_then(|v| v.to_str().ok())
            .map(|s| s.split(',').next().unwrap_or(s).trim())
            .and_then(|s| IpAddr::from_str(s).ok());

        Ok(ClientIp(ip))
    }
}

/// User-Agent抽出用エクストラクター
pub struct UserAgent(pub Option<String>);

impl<S> FromRequestParts<S> for UserAgent
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let ua = parts
            .headers
            .get("user-agent")
            .and_then(|v| v.to_str().ok())
            .map(|s| s.to_string());
        Ok(UserAgent(ua))
    }
}

/// Accept-Language抽出用エクストラクター
pub struct AcceptLanguage(pub Option<String>);

impl<S> FromRequestParts<S> for AcceptLanguage
where
    S: Send + Sync,
{
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(parts: &mut Parts, _state: &S) -> Result<Self, Self::Rejection> {
        let al = parts
            .headers
            .get("accept-language")
            .and_then(|v| v.to_str().ok())
            .map(|s| s.to_string());
        Ok(AcceptLanguage(al))
    }
}
