use crate::entities::ema::{Ema, EmaBestBuyDescription, EmaBestBuyUrl, EmaContent, EmaUserName};
use crate::error::AppError;
use sqlx::FromRow;
use sqlx::types::ipnetwork::IpNetwork;
use time::OffsetDateTime;
use utoipa::ToSchema;
use uuid::Uuid;

use serde::{Deserialize, Serialize};
/// DBから受け取る用DTO
#[derive(Debug, Clone, FromRow)]
pub struct EmaRow {
    pub user_id: Uuid,
    pub user_name: String,
    pub content: String,
    pub bestbuy_url: String,
    pub bestbuy_description: String,
    pub ip_address: Option<IpNetwork>,
    pub user_agent: Option<String>,
    pub accept_language: Option<String>,
    pub created_at: OffsetDateTime,
    pub updated_at: OffsetDateTime,
}
impl TryFrom<EmaRow> for Ema {
    type Error = AppError;
    fn try_from(ema_row: EmaRow) -> Result<Self, Self::Error> {
        Ok(Ema {
            user_id: ema_row.user_id,
            user_name: EmaUserName::try_new(ema_row.user_name)?,
            content: EmaContent::try_new(ema_row.content)?,
            bestbuy_url: EmaBestBuyUrl::try_new(ema_row.bestbuy_url)?,
            bestbuy_description: EmaBestBuyDescription::try_new(ema_row.bestbuy_description)?,
            ip_address: ema_row.ip_address,
            user_agent: ema_row.user_agent,
            accept_language: ema_row.accept_language,
            created_at: ema_row.created_at,
            updated_at: ema_row.updated_at,
        })
    }
}

/// フロントから受け取る絵馬作成・更新用のリクエストボディ
#[derive(Deserialize, ToSchema)]
pub struct CreateEmaRequest {
    /// 表示名。最大20文字
    #[schema(max_length = 20)]
    pub user_name: String,
    /// 絵馬の内容。最大100文字
    #[schema(max_length = 100)]
    pub content: String,
    /// ベストバイのURL 最大2048文字
    #[schema(max_length = 2048)]
    pub bestbuy_url: String,
    /// ベストバイの説明 最大140文字
    #[schema(max_length = 140)]
    pub bestbuy_description: String,
}

/// APIレスポンス用のDTO
#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct EmaResponse {
    pub user_name: String,
    pub content: String,

    pub bestbuy_url: String,
    pub bestbuy_description: String,

    // JSONシリアライズ時はrfc3339形式にするための指定。iso8601よりAPI向けらしい
    #[serde(with = "time::serde::rfc3339")]
    pub created_at: OffsetDateTime,
    #[serde(with = "time::serde::rfc3339")]
    pub updated_at: OffsetDateTime,
    /// リクエスト元ユーザー自身の絵馬なら true
    pub is_mine: bool,
}
impl Ema {
    /// EmaモデルからAPIレスポンス用DTOに変換する
    pub fn to_response(&self, is_mine: bool) -> EmaResponse {
        EmaResponse {
            user_name: self.user_name.to_string(),
            content: self.content.to_string(),
            bestbuy_url: self.bestbuy_url.to_string(),
            bestbuy_description: self.bestbuy_description.to_string(),
            created_at: self.created_at,
            updated_at: self.updated_at,
            is_mine,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::entities::ema::{
        MAX_BEST_BUY_DESCRIPTION_LENGTH, MAX_BEST_BUY_URL_LENGTH, MAX_CONTENT_LENGTH,
        MAX_USER_NAME_LENGTH,
    };

    /// DB用DTOからEmaモデルに変換できることを確認
    #[test]
    fn test_ema_try_from_ema_row_success() {
        // Arrange
        let ema_row = EmaRow {
            user_id: Uuid::now_v7(),
            user_name: "a".repeat(MAX_USER_NAME_LENGTH),
            content: "a".repeat(MAX_CONTENT_LENGTH),
            bestbuy_url: "a".repeat(MAX_BEST_BUY_URL_LENGTH),
            bestbuy_description: "a".repeat(MAX_BEST_BUY_DESCRIPTION_LENGTH),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        // Act
        let ema = Ema::try_from(ema_row);
        // Assert
        assert!(ema.is_ok());
    }

    /// 文字数を超えるユーザー名または内容のDB用DTOからEmaモデルに変換できないことを確認
    #[test]
    fn test_ema_try_from_ema_row_failure_return_validation_error() {
        // Arrange
        let ema_row = EmaRow {
            user_id: Uuid::now_v7(),
            user_name: "a".repeat(MAX_USER_NAME_LENGTH + 1),
            content: "a".repeat(MAX_CONTENT_LENGTH + 1),
            bestbuy_url: "a".repeat(MAX_BEST_BUY_URL_LENGTH + 1),
            bestbuy_description: "a".repeat(MAX_BEST_BUY_DESCRIPTION_LENGTH + 1),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        // Act
        let ema = Ema::try_from(ema_row);
        // Assert
        assert!(matches!(ema, Err(AppError::Validation(_))));
    }
}
