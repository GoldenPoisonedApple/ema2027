use async_trait::async_trait;
use sqlx::PgPool;
use uuid::Uuid;

use crate::entities::ema::{Ema, EmaRow};
use crate::error::AppError;

#[async_trait] // 非同期関数を含むトレイト用のマクロ
pub trait EmaRepositoryTrait: Send + Sync {
    async fn upsert(&self, ema: Ema) -> Result<Ema, AppError>;
    async fn find_by_id(&self, user_id: Uuid) -> Result<Option<Ema>, AppError>;
    async fn find_all(&self) -> Result<Vec<Ema>, AppError>;
    async fn delete(&self, user_id: Uuid) -> Result<u64, AppError>;
}

/// Emaテーブルへのアクセスを担当するリポジトリ
/// PgPoolは内部でArc(参照カウント)を使用しているため、Cloneコストは低い
#[derive(Clone)]
pub struct EmaRepository {
    pool: PgPool,
}

impl EmaRepository {
    /// コンストラクタ
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[async_trait]
impl EmaRepositoryTrait for EmaRepository {
    /// 新規絵馬の作成・更新
    ///
    /// # 引数
    /// * `user_id` - Cookie等から特定されたユーザーID (信頼できる値)
    /// * `user_name` - ユーザー名 (表示用)
    /// * `content` - ユーザー入力内容
    /// * `ip_address` - IPアドレス
    /// * `user_agent` - User-Agent
    /// * `accept_language` - Accept-Language
    ///
    /// # 戻り値
    /// * `Ok(Ema)` - DBにより生成されたタイムスタンプを含む完全なモデル
    async fn upsert(&self, ema: Ema) -> Result<Ema, AppError> {
        // query_as! マクロ:
        // コンパイル時にSQL構文と、戻り値(Ema構造体)の型整合性をチェックする。
        // フィールド名とカラム名が完全に一致している必要がある。
        sqlx::query_as!(
        EmaRow,
        r#"
            INSERT INTO ema (user_id, user_name, content, ip_address, user_agent, accept_language, updated_at)
            VALUES ($1, $2, $3, $4, $5, $6, NOW())
            ON CONFLICT (user_id)
            DO UPDATE SET	-- 重複時は内容を上書き
                    user_name = EXCLUDED.user_name,
                    content = EXCLUDED.content,
                    ip_address = EXCLUDED.ip_address,
                    user_agent = EXCLUDED.user_agent,
                    accept_language = EXCLUDED.accept_language,
                    updated_at = NOW()
            RETURNING user_id, user_name, content, ip_address, user_agent, accept_language, created_at, updated_at
            "#,
        ema.user_id,
        ema.user_name.to_string(),
        ema.content.to_string(),
        ema.ip_address,
        ema.user_agent,
        ema.accept_language
        )
        .fetch_one(&self.pool)
        .await?
        .try_into()
    }

    /// IDによる検索 (SELECT)
    ///
    /// 戻り値Option<Ema>
    async fn find_by_id(&self, user_id: Uuid) -> Result<Option<Ema>, AppError> {
        sqlx::query_as!(
        EmaRow,
        r#"
            SELECT user_id, user_name, content, NULL::inet AS ip_address, NULL::text AS user_agent, NULL::varchar AS accept_language, created_at, updated_at
            FROM ema
            WHERE user_id = $1
            "#,
        user_id
        )
        .fetch_optional(&self.pool)
        .await?
        .map(|row| row.try_into())      // Option<EmaRow> -> Option<Result<Ema, AppError>>
        // transpose: Option<Result<T, E>> -> Result<Option<T>, E>
        .transpose() // Option<Result<Ema, AppError>> -> Result<Option<Ema>, AppError>
    }

    /// 全件取得 (一覧表示用)
    ///
    /// 作成日時の新しい順（降順）で取得する。
    async fn find_all(&self) -> Result<Vec<Ema>, AppError> {
        sqlx::query_as!(
        EmaRow,
        r#"
            SELECT user_id, user_name, content, NULL::inet AS ip_address, NULL::text AS user_agent, NULL::varchar AS accept_language, created_at, updated_at
            FROM ema
            ORDER BY created_at DESC
            LIMIT 100 -- 安全のため上限を設定（必要に応じてページネーションに変更）
            "#
        )
        .fetch_all(&self.pool)
        .await?
        .into_iter()
        .map(|row| row.try_into())
        .collect()
    }

    /// 削除
    /// 戻り値は影響を受けた行数
    async fn delete(&self, user_id: Uuid) -> Result<u64, AppError> {
        let result = sqlx::query!(
            r#"
			DELETE FROM ema
			WHERE user_id = $1
			"#,
            user_id
        )
        .execute(&self.pool)
        .await?;

        Ok(result.rows_affected())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::entities::ema::{Ema, EmaContent, EmaUserName};
    use time::OffsetDateTime;

    #[sqlx::test]
    async fn test_upsert_success_create_new_ema(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        // Act
        let result = repository.upsert(ema.clone()).await;
        // Assert
        let ema_list = repository.find_all().await.expect("Failed to find ema");
        assert_eq!(ema_list.len(), 1); // 1件のみ増える事
        assert!(ema_list.iter().any(|e| e.user_id == ema.user_id)); // 増えたものが作成したものであること
        assert!(result.is_ok());
    }

    #[sqlx::test]
    async fn test_upsert_success_update_ema(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let mut ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        let _ = repository.upsert(ema.clone()).await;
        // Act
        ema.user_name = EmaUserName::try_new("update".to_string()).unwrap();
        let result = repository.upsert(ema.clone()).await;
        // Assert
        let ema_list = repository.find_all().await.expect("Failed to find ema");
        assert_eq!(ema_list.len(), 1); // 1件のみ増える事
        assert!(ema_list.iter().any(|e| e.user_id == ema.user_id)); // 増えたものが作成したものであること
        assert!(result.is_ok());
        assert_eq!(
            result.unwrap().user_name.to_string(),
            ema.user_name.to_string()
        ); // 更新されていること
    }

    #[sqlx::test]
    async fn test_find_by_id_success(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        let _ = repository.upsert(ema.clone()).await;
        // Act
        let result = repository.find_by_id(ema.user_id).await;
        // Assert
        assert_eq!(
            result.unwrap().unwrap().user_name.to_string(),
            ema.user_name.to_string()
        );
    }

    #[sqlx::test]
    async fn test_find_all_success(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let mut ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        let _ = repository.upsert(ema.clone()).await;
        ema.user_id = Uuid::now_v7();
        let _ = repository.upsert(ema.clone()).await;
        // Act
        let result = repository.find_all().await;
        // Assert
        assert!(result.is_ok());
        assert_eq!(result.unwrap().len(), 2); // 全て取得できていること
    }

    #[sqlx::test]
    async fn test_delete_success(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let mut ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        let _ = repository.upsert(ema.clone()).await;
        ema.user_id = Uuid::now_v7();
        let _ = repository.upsert(ema.clone()).await;
        // Act
        let result = repository.delete(ema.user_id).await;
        // Assert
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), 1); // 1件のみ削除できていること
        let ema_list = repository.find_all().await.expect("Failed to find ema");
        assert_eq!(ema_list.len(), 1); // 件数が1件減っていること
        assert!(ema_list.iter().any(|e| e.user_id != ema.user_id)); // 削除されたものが取得できていないこと
    }

    #[sqlx::test]
    async fn test_delete_success_not_found(pool: PgPool) {
        // Arrange
        let repository = EmaRepository::new(pool);
        let mut ema = Ema {
            user_id: Uuid::now_v7(),
            user_name: EmaUserName::try_new("test".to_string()).unwrap(),
            content: EmaContent::try_new("test".to_string()).unwrap(),
            ip_address: None,
            user_agent: None,
            accept_language: None,
            created_at: OffsetDateTime::now_utc(),
            updated_at: OffsetDateTime::now_utc(),
        };
        let _ = repository.upsert(ema.clone()).await;
        ema.user_id = Uuid::now_v7();
        // Act
        let result = repository.delete(ema.user_id).await;
        // Assert
        assert!(result.is_ok());
        assert_eq!(result.unwrap(), 0); // 件数が0であること
        let ema_list = repository.find_all().await.expect("Failed to find ema");
        assert_eq!(ema_list.len(), 1); // 件数が減っていない事
    }
}
