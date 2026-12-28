use axum::{Json, extract::State, http::StatusCode, response::IntoResponse};
use sqlx::types::ipnetwork::IpNetwork;
use std::sync::Arc;

use crate::{
    dtos::ema::{CreateEmaRequest, EmaResponse},
    entities::error::ErrorResponse,
    error::AppError,
    handlers::extractors::{AcceptLanguage, AuthUser, ClientIp, UserAgent},
    repositories::ema::EmaRepositoryTrait,
    services::ema::EmaService,
};

// --- Handlers ---

/// 絵馬投稿・更新
#[utoipa::path(
    post,
    path = "/api/ema",
    tag = "ema",
    params(
        ("ema_user_id" = Option<Uuid>, Cookie, description = "ユーザー識別子。未送信または UUID として不正な場合はサーバーが新規発行する"),
    ),
    request_body = CreateEmaRequest,
    responses(
        (status = 200, description = "Upsert Success", body = EmaResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 400, description = "Bad Request。文字数超過時は application/json の ErrorResponse。JSON 構文エラー時は text/plain",
            content(
                (ErrorResponse = "application/json"),
                (String = "text/plain"),
            ),
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 413, description = "Payload Too Large。リクエストボディが上限を超えた場合。text/plain", body = String, content_type = "text/plain",
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 415, description = "Unsupported Media Type。Content-Type が application/json でない場合。text/plain", body = String, content_type = "text/plain",
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 422, description = "Unprocessable Entity。JSON の形が CreateEmaRequest に合わない場合。text/plain", body = String, content_type = "text/plain",
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 429, description = "Too Many Requests。X-Forwarded-For が解釈できた場合、同一 IP からの書き込みは 3 秒に 1 回まで", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 500, description = "Internal Server Error", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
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
            payload.bestbuy_url,
            payload.bestbuy_description,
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
    path = "/api/ema",
    tag = "ema",
    params(
        ("ema_user_id" = Option<Uuid>, Cookie, description = "ユーザー識別子。未送信または UUID として不正な場合はサーバーが新規発行する。is_mine の判定に使う"),
    ),
    responses(
        (status = 200, description = "Get All List Success。created_at の降順、最大 100 件", body = Vec<EmaResponse>,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 429, description = "Too Many Requests。X-Forwarded-For が解釈できた場合、同一 IP からの読み込みは 1 秒に 1 回まで", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 500, description = "Internal Server Error", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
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
///
/// Cookie `ema_user_id` で特定した、リクエスト元ユーザー自身の絵馬を返す。
#[utoipa::path(
    get,
    path = "/api/ema/me",
    tag = "ema",
    params(
        ("ema_user_id" = Option<Uuid>, Cookie, description = "ユーザー識別子。未送信または UUID として不正な場合はサーバーが新規発行する"),
    ),
    responses(
        (status = 200, description = "Get Success", body = EmaResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 404, description = "Not Found", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 429, description = "Too Many Requests。X-Forwarded-For が解釈できた場合、同一 IP からの読み込みは 1 秒に 1 回まで", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 500, description = "Internal Server Error", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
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
///
/// Cookie `ema_user_id` で特定した、リクエスト元ユーザー自身の絵馬を削除する。
#[utoipa::path(
    delete,
    path = "/api/ema/me",
    tag = "ema",
    params(
        ("ema_user_id" = Option<Uuid>, Cookie, description = "ユーザー識別子。未送信または UUID として不正な場合はサーバーが新規発行する"),
    ),
    responses(
        (status = 204, description = "Delete Success",
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 404, description = "Not Found", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 429, description = "Too Many Requests。X-Forwarded-For が解釈できた場合、同一 IP からの書き込みは 3 秒に 1 回まで", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
        (status = 500, description = "Internal Server Error", body = ErrorResponse,
            headers(
                ("set-cookie" = String, description = "ema_user_id が無い、または UUID として不正な場合に発行される"),
            )
        ),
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
