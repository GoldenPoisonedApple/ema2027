use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use sqlx::types::ipnetwork::IpNetwork;
use time::OffsetDateTime;
use uuid::Uuid;

/**
 * 絵馬データ
 * DBのemaテーブルに対応するモデル
 */
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct Ema {
    /// ユーザーID
    pub user_id: Uuid,
    /// ユーザー名
    pub user_name: String,
    /// 絵馬内容
    pub content: String,

    /// IPアドレス (情報収集用)
    #[serde(skip)]
    pub ip_address: Option<IpNetwork>,
    /// User-Agent (情報収集用)
    #[serde(skip)]
    pub user_agent: Option<String>,
    /// Accept-Language (情報収集用)
    #[serde(skip)]
    pub accept_language: Option<String>,

    // JSONシリアライズ時はrfc3339形式にするための指定。iso8601よりAPI向けらしい
    #[serde(with = "time::serde::rfc3339")]
    pub created_at: OffsetDateTime,

    #[serde(with = "time::serde::rfc3339")]
    pub updated_at: OffsetDateTime,
}

// --- DTOs (Data Transfer Objects) ---
/// フロントから受け取る絵馬作成・更新用のリクエストボディ
#[derive(Deserialize)]
pub struct CreateEmaRequest {
    pub user_name: String,
    pub content: String,
}

/// APIレスポンス用のDTO
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EmaResponse {
    pub user_name: String,
    pub content: String,
    #[serde(with = "time::serde::rfc3339")]
    pub created_at: OffsetDateTime,
    #[serde(with = "time::serde::rfc3339")]
    pub updated_at: OffsetDateTime,
    pub is_mine: bool,
}

impl Ema {
    /// EmaモデルからAPIレスポンス用DTOに変換する
    pub fn to_response(&self, is_mine: bool) -> EmaResponse {
        EmaResponse {
            user_name: self.user_name.clone(),
            content: self.content.clone(),
            created_at: self.created_at,
            updated_at: self.updated_at,
            is_mine,
        }
    }
}
