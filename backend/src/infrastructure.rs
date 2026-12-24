use crate::config::AppConfig;
use crate::error::AppError;
use sqlx::{PgPool, postgres::PgPoolOptions};

const MAX_CONNECTIONS: u32 = 30;

/// DB接続を確立する
/// * 戻り値: DatabaseConnection - DB接続
pub async fn establish_db_connection(config: &AppConfig) -> Result<PgPool, AppError> {
    // URL取得
    let database_url = config.database_url.clone();
    // 接続設定
    let pool = PgPoolOptions::new()
        .max_connections(MAX_CONNECTIONS)
        .connect(&database_url)
        .await?;
    // 接続確立
    tracing::info!("Connected to Database");
    Ok(pool)
}

/// DBヘルスチェック
pub async fn ping_database(pool: &PgPool) -> Result<(), AppError> {
    pool.acquire().await?;
    Ok(())
}
