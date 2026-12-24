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









#[cfg(test)]
mod tests {
    use super::*;
    use axum::http::{HeaderValue, Request};
    use tower_cookies::cookie::SameSite;

    fn empty_parts() -> Parts {
        Request::new(()).into_parts().0
    }

    fn parts_with_header(name: &'static str, value: HeaderValue) -> Parts {
        let mut parts = empty_parts();
        parts.headers.insert(name, value);
        parts
    }

    /// CookieManagerLayer が入れた Cookies を模して AuthUser 抽出用の Parts を作る
    fn parts_with_cookies(cookie_value: Option<&str>) -> (Parts, Cookies) {
        let mut parts = empty_parts();
        let cookies = Cookies::default();
        if let Some(value) = cookie_value {
            cookies.add(Cookie::new(COOKIE_NAME, value.to_string()));
        }
        parts.extensions.insert(cookies.clone());
        (parts, cookies)
    }

    async fn extract_auth_user(parts: &mut Parts) -> Result<AuthUser, (StatusCode, &'static str)> {
        AuthUser::from_request_parts(parts, &()).await
    }

    /// Cookies layer が無い場合は 500 を返す
    #[tokio::test]
    async fn auth_user_rejects_when_cookies_layer_is_missing() {
        // Arrange
        let mut parts = empty_parts();
        // Act
        let result = extract_auth_user(&mut parts).await;
        // Assert
        assert_eq!(
            result.err(),
            Some((StatusCode::INTERNAL_SERVER_ERROR, "Cookies layer missing"))
        );
    }

    /// 正しい UUID クッキーがあればその ID を再利用する
    #[tokio::test]
    async fn auth_user_reuses_valid_cookie_id() {
        // Arrange
        let existing_id = Uuid::new_v4();
        let (mut parts, cookies) = parts_with_cookies(Some(&existing_id.to_string()));
        // Act
        let user = extract_auth_user(&mut parts)
            .await
            .expect("extract AuthUser");
        // Assert
        assert_eq!(user.id, existing_id);
        assert_eq!(
            cookies.get(COOKIE_NAME).map(|c| c.value().to_string()),
            Some(existing_id.to_string())
        );
    }

    /// クッキーが無い場合は新しい ID を発行し、セキュリティ属性付きで保存する
    #[tokio::test]
    async fn auth_user_issues_cookie_when_missing() {
        // Arrange
        let (mut parts, cookies) = parts_with_cookies(None);
        // Act
        let user = extract_auth_user(&mut parts)
            .await
            .expect("extract AuthUser");
        // Assert
        let issued = cookies.get(COOKIE_NAME).expect("issued cookie");
        assert_eq!(issued.value(), user.id.to_string());
        assert_eq!(issued.secure(), Some(true));
        assert_eq!(issued.http_only(), Some(true));
        assert_eq!(issued.path(), Some("/"));
        assert_eq!(issued.same_site(), Some(SameSite::Lax));
        assert_eq!(issued.max_age(), Some(Duration::days(365)));
    }

    /// UUID として不正なクッキーは捨てて新しい ID を発行する
    #[tokio::test]
    async fn auth_user_reissues_cookie_when_value_is_invalid() {
        // Arrange
        let (mut parts, cookies) = parts_with_cookies(Some("not-a-uuid"));
        // Act
        let user = extract_auth_user(&mut parts)
            .await
            .expect("extract AuthUser");
        // Assert
        let issued = cookies.get(COOKIE_NAME).expect("issued cookie");
        assert_eq!(issued.value(), user.id.to_string());
        assert_ne!(issued.value(), "not-a-uuid");
    }

    /// X-Forwarded-For からクライアント IP を取り出す
    #[tokio::test]
    async fn client_ip_parses_forwarded_for_header() {
        // Arrange
        let cases = [
            (None, None),
            (Some("203.0.113.10"), Some("203.0.113.10".parse().unwrap())),
            (
                Some("203.0.113.10, 198.51.100.20"),
                Some("203.0.113.10".parse().unwrap()),
            ),
            (
                Some("  203.0.113.10  "),
                Some("203.0.113.10".parse().unwrap()),
            ),
            (Some("2001:db8::1"), Some("2001:db8::1".parse().unwrap())),
            (Some("not-an-ip"), None),
            (Some(""), None),
        ];

        for (header, expected) in cases {
            let mut parts = match header {
                Some(value) => {
                    parts_with_header("x-forwarded-for", HeaderValue::from_str(value).unwrap())
                }
                None => empty_parts(),
            };
            // Act
            let ClientIp(actual) = ClientIp::from_request_parts(&mut parts, &())
                .await
                .expect("extract ClientIp");
            // Assert
            assert_eq!(actual, expected, "header={header:?}");
        }
    }

    /// UTF-8 でない X-Forwarded-For は IP なしとして扱う
    #[tokio::test]
    async fn client_ip_returns_none_when_header_is_not_utf8() {
        // Arrange
        let mut parts =
            parts_with_header("x-forwarded-for", HeaderValue::from_bytes(&[0xff]).unwrap());
        // Act
        let ClientIp(actual) = ClientIp::from_request_parts(&mut parts, &())
            .await
            .expect("extract ClientIp");
        // Assert
        assert_eq!(actual, None);
    }

    /// User-Agent ヘッダーの有無をそのまま返す
    #[tokio::test]
    async fn user_agent_returns_header_or_none() {
        // Arrange
        let mut missing = empty_parts();
        let mut present = parts_with_header("user-agent", HeaderValue::from_static("ema-test"));
        // Act
        let missing_ua = UserAgent::from_request_parts(&mut missing, &())
            .await
            .expect("extract UserAgent");
        let present_ua = UserAgent::from_request_parts(&mut present, &())
            .await
            .expect("extract UserAgent");
        // Assert
        assert_eq!(missing_ua.0, None);
        assert_eq!(present_ua.0.as_deref(), Some("ema-test"));
    }

    /// Accept-Language ヘッダーの有無をそのまま返す
    #[tokio::test]
    async fn accept_language_returns_header_or_none() {
        // Arrange
        let mut missing = empty_parts();
        let mut present = parts_with_header("accept-language", HeaderValue::from_static("ja"));
        // Act
        let missing_al = AcceptLanguage::from_request_parts(&mut missing, &())
            .await
            .expect("extract AcceptLanguage");
        let present_al = AcceptLanguage::from_request_parts(&mut present, &())
            .await
            .expect("extract AcceptLanguage");
        // Assert
        assert_eq!(missing_al.0, None);
        assert_eq!(present_al.0.as_deref(), Some("ja"));
    }
}
