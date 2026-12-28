use crate::entities::ema::{Ema, EmaBestBuyDescription, EmaBestBuyUrl, EmaContent, EmaUserName};
use crate::error::AppError;
use crate::repositories::ema::EmaRepositoryTrait;
use moka::future::Cache;
use sqlx::types::ipnetwork::IpNetwork;
use std::net::IpAddr;
use std::time::Duration;
use time::OffsetDateTime;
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
    /// しょうがない
    #[allow(clippy::too_many_arguments)]
    pub async fn upsert(
        &self,
        user_id: Uuid,
        user_name: String,
        content: String,
        bestbuy_url: String,
        bestbuy_description: String,
        ip_address: Option<IpNetwork>,
        user_agent: Option<String>,
        accept_language: Option<String>,
    ) -> Result<Ema, AppError> {
        // IPアドレスによるレート制限チェック
        if let Some(ip_addr) = ip_address {
            self.check_write_rate_limit(ip_addr.ip()).await?;
        }
        // Repositoryの呼び出し
        let ema = self
            .repository
            .upsert(Ema {
                user_id,
                user_name: EmaUserName::try_new(user_name)?,
                content: EmaContent::try_new(content)?,
                bestbuy_url: EmaBestBuyUrl::try_new(bestbuy_url)?,
                bestbuy_description: EmaBestBuyDescription::try_new(bestbuy_description)?,
                ip_address,
                user_agent,
                accept_language,
                created_at: OffsetDateTime::now_utc(),
                updated_at: OffsetDateTime::now_utc(),
            })
            .await?;
        Ok(ema)
    }

    /// IDで取得する
    /// データが存在しない場合、AppError::NotFound を返すように変換する
    pub async fn get(&self, user_id: Uuid, ip_address: Option<IpNetwork>) -> Result<Ema, AppError> {
        // IPアドレスによるレート制限チェック
        if let Some(ip_addr) = ip_address {
            self.check_read_rate_limit(ip_addr.ip()).await?;
        }
        let opt = self.repository.find_by_id(user_id).await?;
        // Option -> Result 変換
        opt.ok_or(AppError::NotFound)
    }

    /// 一覧を取得する
    pub async fn get_all(&self, ip_address: Option<IpNetwork>) -> Result<Vec<Ema>, AppError> {
        // IPアドレスによるレート制限チェック
        if let Some(ip_addr) = ip_address {
            self.check_read_rate_limit(ip_addr.ip()).await?;
        }
        let list = self.repository.find_all().await?;
        Ok(list)
    }

    /// 削除する
    /// 削除対象が存在しなかった場合もエラーとみなす設計にする
    pub async fn delete(
        &self,
        user_id: Uuid,
        ip_address: Option<IpNetwork>,
    ) -> Result<(), AppError> {
        // IPアドレスによるレート制限チェック
        if let Some(ip_addr) = ip_address {
            self.check_write_rate_limit(ip_addr.ip()).await?;
        }
        // Act
        let count = self.repository.delete(user_id).await?;

        if count == 0 {
            // 削除しようとしたが無い = NotFound
            return Err(AppError::NotFound);
        }

        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::repositories::ema::EmaRepository;
    use sqlx::PgPool;
    use std::net::Ipv4Addr;
    use tokio::time::sleep;

    #[sqlx::test]
    async fn test_check_write_rate_limit_success(pool: PgPool) {
        // Arrange
        let service = EmaService::new(EmaRepository::new(pool));
        // Act
        service
            .check_write_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await
            .expect("Failed to check write rate limit");
        sleep(WRITE_LIMIT_DURATION + Duration::from_millis(100)).await;
        let result = service
            .check_write_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await;
        // Assert
        assert!(result.is_ok());
    }

    #[sqlx::test]
    async fn test_check_write_rate_limit_failure(pool: PgPool) {
        // Arrange
        let service = EmaService::new(EmaRepository::new(pool));
        // Act
        service
            .check_write_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await
            .expect("Failed to check write rate limit");
        sleep(WRITE_LIMIT_DURATION - Duration::from_millis(100)).await;
        let result = service
            .check_write_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await;
        // Assert
        assert!(matches!(result, Err(AppError::TooManyRequests)));
    }

    #[sqlx::test]
    async fn test_check_read_rate_limit_success(pool: PgPool) {
        // Arrange
        let service = EmaService::new(EmaRepository::new(pool));
        // Act
        service
            .check_read_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await
            .expect("Failed to check read rate limit");
        sleep(READ_LIMIT_DURATION + Duration::from_millis(100)).await;
        let result = service
            .check_read_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await;
        // Assert
        assert!(result.is_ok());
    }

    #[sqlx::test]
    async fn test_check_read_rate_limit_failure(pool: PgPool) {
        // Arrange
        let service = EmaService::new(EmaRepository::new(pool));
        // Act
        service
            .check_read_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await
            .expect("Failed to check read rate limit");
        sleep(READ_LIMIT_DURATION - Duration::from_millis(100)).await;
        let result = service
            .check_read_rate_limit(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1)))
            .await;
        // Assert
        assert!(matches!(result, Err(AppError::TooManyRequests)));
    }
}
