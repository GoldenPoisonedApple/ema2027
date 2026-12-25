use serde::Serialize;
use utoipa::ToSchema;

/// AppError が返す JSON エラーボディ
#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct ErrorResponse {
    pub error: String,
}
