use crate::entities::health::{LivenessResponse, ReadinessResponse};
use crate::services::health::check_readiness;
use crate::state::HealthState;
use axum::{Json, extract::State, http::StatusCode};

/// ライブネスチェック
#[utoipa::path(
    get,
    path = "/health/live",
    responses(
        (status = 200, description = "Liveness Check Success", body = LivenessResponse),
    )
)]
pub async fn liveness() -> (StatusCode, Json<LivenessResponse>) {
    (
        StatusCode::OK,
        Json(LivenessResponse {
            status: "ok".to_string(),
        }),
    )
}

/// リーディネスチェック
#[utoipa::path(
    get,
    path = "/health/ready",
    responses(
        (status = 200, description = "Readiness Check Success", body = ReadinessResponse),
    )
)]
pub async fn readiness(
    State(health_state): State<HealthState>,
) -> (StatusCode, Json<ReadinessResponse>) {
    let response = check_readiness(&health_state).await;
    let code = if response.status == "ok" {
        StatusCode::OK
    } else {
        StatusCode::SERVICE_UNAVAILABLE
    };
    (code, Json(response))
}
