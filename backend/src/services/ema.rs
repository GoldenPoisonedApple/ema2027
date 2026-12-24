use crate::entities::ema::Ema;
use crate::error::AppError;
use crate::repositories::ema::EmaRepositoryTrait;
use moka::future::Cache;
use sqlx::types::ipnetwork::IpNetwork;
use std::net::IpAddr;
use std::time::Duration;
use uuid::Uuid;

/// ビジネスロジックを担当するサービス
/// データの加工、バリデーション、エラーの意味付けを行う
#[derive(Clone)]
pub struct EmaService<R: EmaRepositoryTrait> {
    repository: R,
    write_limit_cache: Cache<IpAddr, ()>, // 書き込み制限用
    read_limit_cache: Cache<IpAddr, ()>,  // 読み込み制限用
}

const WRITE_LIMIT_DURATION: Duration = Duration::from_secs(3);
const READ_LIMIT_DURATION: Duration = Duration::from_secs(1);

impl<R: EmaRepositoryTrait> EmaService<R> {
    pub fn new(repository: R) -> Self {
        let write_limit_cache = Cache::builder()
            .time_to_live(WRITE_LIMIT_DURATION) // 3秒に1回まで
            .build();

        let read_limit_cache = Cache::builder()
            .time_to_live(READ_LIMIT_DURATION) // 1秒に1回まで
            .build();
        Self {
            repository,
            write_limit_cache,
            read_limit_cache,
        }
    }

    /// 書き込み系（upsert, delete）のレート制限
    pub async fn check_write_rate_limit(&self, ip: IpAddr) -> Result<(), AppError> {
        if self.write_limit_cache.get(&ip).await.is_some() {
            return Err(AppError::TooManyRequests);
        }
        self.write_limit_cache.insert(ip, ()).await;
        Ok(())
    }

    /// 読み込み系（list, get）のレート制限
    pub async fn check_read_rate_limit(&self, ip: IpAddr) -> Result<(), AppError> {
        if self.read_limit_cache.get(&ip).await.is_some() {
            return Err(AppError::TooManyRequests);
        }
        self.read_limit_cache.insert(ip, ()).await;
        Ok(())
    }

    /// 絵馬を作成・更新する
    /// 文字数制限などのビジネスルールがあればここで検証する
    pub async fn upsert(
        &self,
        user_id: Uuid,
        user_name: String,
        content: String,
        ip_address: Option<IpNetwork>,
        user_agent: Option<String>,
        accept_language: Option<String>,
    ) -> Result<Ema, AppError> {
        // validate DBのCHECK制約もありはするが
        if content.chars().count() > 50 {
            return Err(AppError::Validation(
                "Content must be 50 chars or less".to_string(),
            ));
        }
        if user_name.chars().count() > 20 {
            return Err(AppError::Validation(
                "User name must be 30 chars or less".to_string(),
            ));
        }

        // Repositoryの呼び出し。
        let ema = self
            .repository
            .upsert(
                user_id,
                user_name,
                content,
                ip_address,
                user_agent,
                accept_language,
            )
            .await?;
        Ok(ema)
    }

    /// IDで取得する
    /// データが存在しない場合、AppError::NotFound を返すように変換する
    pub async fn get(&self, user_id: Uuid) -> Result<Ema, AppError> {
        let opt = self.repository.find_by_id(user_id).await?;

        // Option -> Result 変換
        opt.ok_or(AppError::NotFound)
    }

    /// 一覧を取得する
    pub async fn get_all(&self) -> Result<Vec<Ema>, AppError> {
        let list = self.repository.find_all().await?;
        Ok(list)
    }

    /// 削除する
    /// 削除対象が存在しなかった場合もエラーとみなす設計にする
    pub async fn delete(&self, user_id: Uuid) -> Result<(), AppError> {
        let count = self.repository.delete(user_id).await?;

        if count == 0 {
            // 削除しようとしたが無い = NotFound
            return Err(AppError::NotFound);
        }

        Ok(())
    }
}

// #[cfg(test)]
// mod tests {
//   use super::*;
//   use crate::repositories::ema::MockCalligraphyRepositoryTrait;
//   use sqlx::types::ipnetwork::IpNetwork;
//   use std::net::IpAddr;
//   use time::OffsetDateTime;

//   /// 書き初めサービスの単体テスト
//   #[tokio::test]
//   async fn test_upsert_success() {
//     let mut mock_repo = MockCalligraphyRepositoryTrait::new();
//     let user_id = Uuid::new_v4();
//     let user_name = "テストユーザー".to_string();
//     let content = "Happy New Year".to_string();
//     let ip_address = Some(IpNetwork::from(IpAddr::V4(std::net::Ipv4Addr::new(127, 0, 0, 1))));
//     let expected_calligraphy = Calligraphy {
//       user_id,
//       user_name: user_name.clone(),
//       content: content.clone(),
//       ip_address: ip_address.clone(),
//       user_agent: None,
//       accept_language: None,
//       created_at: OffsetDateTime::now_utc(),
//       updated_at: OffsetDateTime::now_utc(),
//     };
//     let returned_calligraphy = expected_calligraphy.clone();

//     mock_repo
//       .expect_create()
//       .with(
//         mockall::predicate::eq(user_id),
//         mockall::predicate::eq(user_name.clone()),
//         mockall::predicate::eq(content.clone()),
//         mockall::predicate::eq(ip_address),
//         mockall::predicate::eq(None),
//         mockall::predicate::eq(None),
//       )
//       .times(1)
//       .returning(move |_, _, _, _, _, _| Ok(returned_calligraphy.clone()));
//     let service = CalligraphyService::new(mock_repo);
//     let result = service
//       .upsert(user_id, user_name.clone(), content, ip_address, None, None)
//       .await;

//     assert!(result.is_ok());
//     assert_eq!(result.as_ref().unwrap().user_name, user_name);
//     assert_eq!(result.unwrap().content, "Happy New Year");
//   }

//   /// 書き込み バリデーションエラーのテスト
//   #[tokio::test]
//   async fn test_upsert_validation_error() {
//     let mock_repo = MockCalligraphyRepositoryTrait::new();
//     let service = CalligraphyService::new(mock_repo);
//     let user_id = Uuid::new_v4();
//     let long_content = "a".repeat(51);
//     let user_name = "テストユーザー".to_string();
//     let ip_address = Some(IpNetwork::from(IpAddr::V4(std::net::Ipv4Addr::new(127, 0, 0, 1))));

//     let result = service
//       .upsert(user_id, user_name, long_content, ip_address, None, None)
//       .await;

//     assert!(matches!(result, Err(AppError::Validation(_))));
//   }

//   /// 書き込み ユーザー名バリデーションエラーのテスト
//   #[tokio::test]
//   async fn test_upsert_username_validation_error() {
//     let mock_repo = MockCalligraphyRepositoryTrait::new();
//     let service = CalligraphyService::new(mock_repo);
//     let user_id = Uuid::new_v4();
//     let content = "Valid content".to_string();
//     let long_user_name = "a".repeat(21);
//     let ip_address = Some(IpNetwork::from(IpAddr::V4(std::net::Ipv4Addr::new(127, 0, 0, 1))));

//     let result = service
//       .upsert(user_id, long_user_name, content, ip_address, None, None)
//       .await;

//     assert!(matches!(result, Err(AppError::Validation(_))));
//   }

//   /// ID取得 成功のテスト
//   #[tokio::test]
//   async fn test_get_found() {
//     let mut mock_repo = MockCalligraphyRepositoryTrait::new();
//     let user_id = Uuid::new_v4();
//     let user_name = "テストユーザー".to_string();
//     let content = "Found".to_string();
//     let expected_calligraphy = Calligraphy {
//       user_id,
//       user_name: user_name.clone(),
//       content: content.clone(),
//       ip_address: Some(IpNetwork::from(IpAddr::V4(std::net::Ipv4Addr::new(
//         127, 0, 0, 1,
//       )))),
//       user_agent: None,
//       accept_language: None,
//       created_at: OffsetDateTime::now_utc(),
//       updated_at: OffsetDateTime::now_utc(),
//     };
//     let returned_calligraphy = expected_calligraphy.clone();

//     mock_repo
//       .expect_find_by_id()
//       .with(mockall::predicate::eq(user_id))
//       .times(1)
//       .returning(move |_| Ok(Some(returned_calligraphy.clone())));

//     let service = CalligraphyService::new(mock_repo);
//     let result = service.get(user_id).await;

//     assert!(result.is_ok());
//     assert_eq!(result.as_ref().unwrap().user_name, user_name);
//     assert_eq!(result.unwrap().content, content);
//   }

//   /// ID取得 NotFoundエラーのテスト
//   #[tokio::test]
//   async fn test_get_not_found() {
//     let mut mock_repo = MockCalligraphyRepositoryTrait::new();
//     let user_id = Uuid::new_v4();

//     mock_repo
//       .expect_find_by_id()
//       .with(mockall::predicate::eq(user_id))
//       .times(1)
//       .returning(|_| Ok(None));

//     let service = CalligraphyService::new(mock_repo);
//     let result = service.get(user_id).await;

//     assert!(matches!(result, Err(AppError::NotFound)));
//   }

//   /// 削除 成功のテスト
//   #[tokio::test]
//   async fn test_delete_success() {
//     let mut mock_repo = MockCalligraphyRepositoryTrait::new();
//     let user_id = Uuid::new_v4();

//     mock_repo
//       .expect_delete()
//       .with(mockall::predicate::eq(user_id))
//       .times(1)
//       .returning(|_| Ok(1));

//     let service = CalligraphyService::new(mock_repo);
//     let result = service.delete(user_id).await;

//     assert!(result.is_ok());
//   }

//   /// 削除 NotFoundエラーのテスト
//   #[tokio::test]
//   async fn test_delete_not_found() {
//     let mut mock_repo = MockCalligraphyRepositoryTrait::new();
//     let user_id = Uuid::new_v4();

//     mock_repo
//       .expect_delete()
//       .with(mockall::predicate::eq(user_id))
//       .times(1)
//       .returning(|_| Ok(0));

//     let service = CalligraphyService::new(mock_repo);
//     let result = service.delete(user_id).await;

//     assert!(matches!(result, Err(AppError::NotFound)));
//   }
// }
