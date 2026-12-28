use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use sqlx::types::ipnetwork::IpNetwork;
use std::ops::Deref;
use time::OffsetDateTime;
use utoipa::ToSchema;
use uuid::Uuid;

use crate::error::AppError;

pub const MAX_USER_NAME_LENGTH: usize = 20;
pub const MAX_CONTENT_LENGTH: usize = 50;

/// 絵馬ユーザー名 new_typeパターン
#[derive(Debug, Clone)]
pub struct EmaUserName(String);
impl EmaUserName {
    pub fn try_new(value: String) -> Result<Self, AppError> {
        if value.chars().count() > MAX_USER_NAME_LENGTH {
            return Err(AppError::Validation(format!(
                "User name must be {} chars or less",
                MAX_USER_NAME_LENGTH
            )));
        }
        Ok(Self(value))
    }
}
/// Deref: 参照を&strに変換する
/// AsRefと違って暗黙的に変換できる
impl Deref for EmaUserName {
    type Target = str;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}

/// 絵馬内容
#[derive(Debug, Clone)]
pub struct EmaContent(String);
impl EmaContent {
    pub fn try_new(value: String) -> Result<Self, AppError> {
        if value.chars().count() > MAX_CONTENT_LENGTH {
            return Err(AppError::Validation(format!(
                "Content must be {} chars or less",
                MAX_CONTENT_LENGTH
            )));
        }
        Ok(Self(value))
    }
}
impl Deref for EmaContent {
    type Target = str;

    fn deref(&self) -> &Self::Target {
        &self.0
    }
}

/**
 * 絵馬データ
 * DBのemaテーブルに対応するモデル
 */
#[derive(Debug, Clone)]
pub struct Ema {
    /// ユーザーID
    pub user_id: Uuid,
    /// ユーザー名
    pub user_name: EmaUserName,
    /// 絵馬内容
    pub content: EmaContent,

    /// IPアドレス (情報収集用)
    pub ip_address: Option<IpNetwork>,
    /// User-Agent (情報収集用)
    pub user_agent: Option<String>,
    /// Accept-Language (情報収集用)
    pub accept_language: Option<String>,

    /// 作成日時
    pub created_at: OffsetDateTime,
    /// 更新日時
    pub updated_at: OffsetDateTime,
}

// --- DTOs (Data Transfer Objects) ---

/// DBから受け取る用DTO
#[derive(Debug, Clone, FromRow)]
pub struct EmaRow {
    pub user_id: Uuid,
    pub user_name: String,
    pub content: String,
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
}

/// APIレスポンス用のDTO
#[derive(Debug, Clone, Serialize, ToSchema)]
pub struct EmaResponse {
    pub user_name: String,
    pub content: String,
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
            created_at: self.created_at,
            updated_at: self.updated_at,
            is_mine,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// DB用DTOからEmaモデルに変換できることを確認
    #[test]
    fn test_ema_try_from_ema_row_success() {
        // Arrange
        let ema_row = EmaRow {
            user_id: Uuid::now_v7(),
            user_name: "a".repeat(MAX_USER_NAME_LENGTH),
            content: "a".repeat(MAX_CONTENT_LENGTH),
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
