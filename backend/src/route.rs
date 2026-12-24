use crate::handlers::{ema, health};
use crate::repositories::ema::EmaRepository;
use crate::state::{AppState, HealthState};
use axum::{
    Router,
    routing::{delete, get, post},
};
use tower_cookies::CookieManagerLayer;

pub fn app_routes(app_state: AppState, health_state: HealthState) -> Router {
    let api_router = Router::new()
        .route("/api/ema", post(ema::upsert::<EmaRepository>))
        .route("/api/ema", get(ema::list::<EmaRepository>))
        .route("/api/ema/me", get(ema::get::<EmaRepository>))
        .route("/api/ema/me", delete(ema::delete::<EmaRepository>))
        .with_state(app_state) // StateとしてServiceを注入
        .layer(CookieManagerLayer::new()); // Cookie管理ミドルウェアの追加 CookieManager: レスポンスが返される直前にSet-Cookieヘッダーを追加する

    let health_router = Router::new()
        .route("/health/liveness", get(health::liveness))
        .route("/health/readiness", get(health::readiness))
        .with_state(health_state);

    Router::new().merge(api_router).merge(health_router)
}
