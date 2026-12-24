use crate::entities::ema::{CreateEmaRequest, EmaResponse};
use crate::entities::error::ErrorResponse;
use crate::entities::health::{LivenessResponse, ReadinessResponse};
use crate::handlers::{ema, health};
use crate::repositories::ema::EmaRepository;
use crate::state::{AppState, HealthState};
use axum::{
    Router,
    routing::{delete, get, post},
};
use tower_cookies::CookieManagerLayer;
use utoipa::OpenApi;
use utoipa_swagger_ui::SwaggerUi;

#[derive(OpenApi)]
#[openapi(
    paths(
        ema::upsert,
        ema::list,
        ema::get,
        ema::delete,
        health::liveness,
        health::readiness,
    ),
    components(
        schemas(
            CreateEmaRequest,
            EmaResponse,
            ErrorResponse,
            LivenessResponse,
            ReadinessResponse,
        )
    ),
    tags(
        (name = "ema", description = "絵馬関連のAPI"),
        (name = "health", description = "起動状態関連のAPI"),
    )
)]
pub struct ApiDoc; // utoipaで生成されたOpenAPIドキュメントを保持する構造体
const SWAGGER_UI_PATH: &str = "/docs";
const OPENAPI_JSON_PATH: &str = "/api/openapi.json";

pub fn app_routes(app_state: AppState, health_state: HealthState) -> Router {
    let api_router = Router::new()
        .route("/api/ema", post(ema::upsert::<EmaRepository>))
        .route("/api/ema", get(ema::list::<EmaRepository>))
        .route("/api/ema/me", get(ema::get::<EmaRepository>))
        .route("/api/ema/me", delete(ema::delete::<EmaRepository>))
        .with_state(app_state) // StateとしてServiceを注入
        .layer(CookieManagerLayer::new()); // Cookie管理ミドルウェアの追加 CookieManager: レスポンスが返される直前にSet-Cookieヘッダーを追加する

    let health_router = Router::new()
        .route("/health/live", get(health::liveness))
        .route("/health/ready", get(health::readiness))
        .with_state(health_state);

    Router::new()
        .merge(api_router)
        .merge(health_router)
        .merge(SwaggerUi::new(SWAGGER_UI_PATH).url(OPENAPI_JSON_PATH, ApiDoc::openapi())) // ドキュメント生成用
}
