use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use sqlx::types::ipnetwork::IpNetwork;
use std::sync::Arc;

use crate::{
    entities::ema::{CreateEmaRequest, EmaResponse},
    error::AppError,
    handlers::extractors::{AcceptLanguage, AuthUser, ClientIp, UserAgent},
    repositories::ema::EmaRepositoryTrait,
    services::ema::EmaService,
};

// --- Handlers ---

/// 絵馬投稿・更新
#[utoipa::path(
    post,
    path = "/ema",
    request_body = CreateEmaRequest,
    responses(
        (status = 200, description = "Upsert Success", body = EmaResponse),
        (status = 400, description = "Bad Request"),
        (status = 429, description = "Too Many Requests"),
        (status = 500, description = "Internal Server Error"),
    )
)]
pub async fn upsert<R: EmaRepositoryTrait>(
    State(service): State<Arc<EmaService<R>>>, // State(service): Stateのserviceだけ取り出す
    auth_user: AuthUser,
    ClientIp(ip): ClientIp,
    UserAgent(user_agent): UserAgent,
    AcceptLanguage(accept_language): AcceptLanguage,
    Json(payload): Json<CreateEmaRequest>,
) -> Result<impl IntoResponse, AppError> {
    let ip_network = ip.map(IpNetwork::from);
    let ema = service
        .upsert(
            auth_user.id,
            payload.user_name,
            payload.content,
            ip_network,
            user_agent,
            accept_language,
        )
        .await?;

    let response = ema.to_response(true);

    Ok((StatusCode::OK, Json(response)))
}

/// 一覧取得
#[utoipa::path(
    get,
    path = "/ema",
    responses(
        (status = 200, description = "Get All List Success", body = Vec<EmaResponse>),
        (status = 429, description = "Too Many Requests"),
        (status = 500, description = "Internal Server Error"),
    )
)]
pub async fn list<R: EmaRepositoryTrait>(
    State(service): State<Arc<EmaService<R>>>,
    auth_user: AuthUser,
    ClientIp(ip): ClientIp,
) -> Result<impl IntoResponse, AppError> {
    // 全件取得
    let list = service.get_all(ip.map(IpNetwork::from)).await?;
    // レスポンス用DTOに変換
    let response: Vec<EmaResponse> = list
        .into_iter()
        .map(|c| {
            let is_mine = c.user_id == auth_user.id;
            c.to_response(is_mine)
        })
        .collect();
    Ok((StatusCode::OK, Json(response)))
}

/// 個別取得
#[utoipa::path(
    get,
    path = "/ema/{id}",
    responses(
        (status = 200, description = "Get Success", body = EmaResponse),
        (status = 429, description = "Too Many Requests"),
        (status = 500, description = "Internal Server Error"),
    )
)]
pub async fn get<R: EmaRepositoryTrait>(
    State(service): State<Arc<EmaService<R>>>,
    auth_user: AuthUser,
    ClientIp(ip): ClientIp,
) -> Result<impl IntoResponse, AppError> {
    // 自分の絵馬を取得
    let ema = service.get(auth_user.id, ip.map(IpNetwork::from)).await?;
    // レスポンス用DTOに変換
    let response = ema.to_response(true);
    Ok((StatusCode::OK, Json(response)))
}

/// 削除
#[utoipa::path(
    delete,
    path = "/ema/{id}",
    responses(
        (status = 204, description = "Delete Success"),
        (status = 404, description = "Not Found"),
        (status = 429, description = "Too Many Requests"),
        (status = 500, description = "Internal Server Error"),
    )
)]
pub async fn delete<R: EmaRepositoryTrait>(
    State(service): State<Arc<EmaService<R>>>,
    auth_user: AuthUser,
    ClientIp(ip): ClientIp,
) -> Result<impl IntoResponse, AppError> {
    service
        .delete(auth_user.id, ip.map(IpNetwork::from))
        .await?;
    Ok(StatusCode::NO_CONTENT)
}
