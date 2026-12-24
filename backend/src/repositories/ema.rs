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
        .transpose()                            // Option<Result<Ema, AppError>> -> Result<Option<Ema>, AppError>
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

// #[cfg(test)]
// mod tests {
//   use super::*;
//   use sqlx::postgres::PgPoolOptions;

//   // 実際にDBに接続して動作確認を行うテスト
//   #[tokio::test]
//   async fn test_crud_scenario() {
//     // 1. 環境設定の読み込み
//     let database_url = std::env::var("DATABASE_URL").expect("DATABASE_URL must be set");

//     // 2. テスト用プール作成
//     let pool = PgPoolOptions::new()
//       .max_connections(1)
//       .connect(&database_url)
//       .await
//       .expect("Failed to connect to DB");

//     let repository = CalligraphyRepository::new(pool.clone());

//     // 3. テストデータの準備 (衝突しないようランダムなUUID生成)
//     let user_id = Uuid::new_v4();
//     let content_1 = "今年の抱負：早起き";
//     let content_2 = "今年の抱負：やっぱり筋トレ";
// 		let user_name_1 = "テストユーザー".to_string();
// 		let user_name_2 = "更新ユーザー".to_string();

//     // --- Test A: 新規作成 (Create/Upsert) ---
//     let created = repository
//       .create(user_id, user_name_1.clone(), content_1.to_string(), None, None, None)
//       .await
//       .expect("Failed to create calligraphy");

//     assert_eq!(created.user_id, user_id);
// 		assert_eq!(created.user_name, user_name_1);
//     assert_eq!(created.content, content_1);
//     println!("Test A Passed: Created successfully");

//     // --- Test B: ID検索 (Read) ---
//     let found = repository
//       .find_by_id(user_id)
//       .await
//       .expect("Failed to find calligraphy")
//       .expect("Ema not found"); // Option unwrapping

//     assert_eq!(found.user_name, user_name_1);
//     assert_eq!(found.content, content_1);
//     println!("Test B Passed: Found by ID");

//     // --- Test C: 更新確認 (Upsert Update) ---
//     let updated = repository
//       .create(user_id, user_name_2.clone(), content_2.to_string(), None, None, None)
//       .await
//       .expect("Failed to update calligraphy");

// 		assert_eq!(updated.user_id, user_id);
//     assert_eq!(updated.user_name, user_name_2);
//     assert_eq!(updated.content, content_2);
//     assert!(
//       updated.updated_at > created.updated_at,
//       "Updated time should be newer"
//     );
//     println!("Test C Passed: Updated content");

//     // --- Test D: 一覧取得 (Find All) ---
//     let list = repository.find_all().await.expect("Failed to find all");

//     // 自分のデータが含まれているか確認
//     let my_data = list.iter().find(|c| c.user_id == user_id);
//     assert!(my_data.is_some());
// 		assert_eq!(my_data.unwrap().user_name, user_name_2);
//     assert_eq!(my_data.unwrap().content, content_2); // 最新の内容であること
//     println!("Test D Passed: Found in list");

//     // --- Cleanup: テストデータの削除 (行儀よく後始末) ---
//     let deleted_count = repository
//       .delete(user_id)
//       .await
//       .expect("Failed to delete calligraphy");
//     assert_eq!(deleted_count, 1);
//     println!("Cleanup Passed: Deleted test data");
//   }
// }
