pub mod entities;
pub mod error;
pub mod extractors;
pub mod handlers;
pub mod repositories;
pub mod services;

use axum::{
    Router,
    routing::{delete, get, post},
};
use repositories::ema::EmaRepository;
use services::ema::EmaService;
use sqlx::PgPool;
use tower_cookies::CookieManagerLayer;

pub fn create_app(pool: PgPool) -> Router {
    // 依存関係の構築 (DI)
    // Pool -> Repository -> Service
    // 起動時に一度だけ構築し、Stateとして注入
    let repository = EmaRepository::new(pool);
    let service = EmaService::new(repository);

    Router::new()
        .route("/api/ema", post(handlers::ema::upsert::<EmaRepository>))
        .route("/api/ema", get(handlers::ema::list::<EmaRepository>))
        .route("/api/ema/me", get(handlers::ema::get::<EmaRepository>))
        .route(
            "/api/ema/me",
            delete(handlers::ema::delete::<EmaRepository>),
        )
        .with_state(service) // StateとしてServiceを注入
        .layer(CookieManagerLayer::new()) // Cookie管理ミドルウェアの追加 CookieManager: レスポンスが返される直前にSet-Cookieヘッダーを追加する
}
