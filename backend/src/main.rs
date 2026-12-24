use server::config::AppConfig;
use server::infrastructure::establish_db_connection;
use server::repositories::ema::EmaRepository;
use server::route::app_routes;
use server::services::ema::EmaService;
use server::state::{AppState, HealthState};
use std::net::SocketAddr;
use std::sync::Arc;
use tower_http::trace::TraceLayer;

// メモリ管理最適化
use mimalloc::MiMalloc;
#[global_allocator]
static GLOBAL: MiMalloc = MiMalloc;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // アプリ設定読み込み
    let config = AppConfig::from_env().map_err(|e| -> Box<dyn std::error::Error> {
        tracing::error!("Failed to load application configuration: {}", e);
        Box::new(e)
    })?;

    // ロガー
    let log_level = config.log_level.clone();
    tracing_subscriber::fmt()
        .with_env_filter(tracing_subscriber::EnvFilter::new(log_level))
        .init();
    tracing::info!("Starting server...");

    // DB接続
    let db_pool = establish_db_connection(&config).await?;

    // migrate適応
    tracing::info!("Applying migrations...");
    sqlx::migrate!("./migrations").run(&db_pool).await?;
    tracing::info!("Migrations applied successfully.");

    // 状態
    let health_state = HealthState {
        db_pool: db_pool.clone(),
    };
    let app_state = AppState {
        ema_service: Arc::new(EmaService::new(EmaRepository::new(db_pool.clone()))),
    };

    // ルーティング
    let app = app_routes(app_state, health_state).layer(TraceLayer::new_for_http()); // リクエストのトレースを有効化

    // サーバー起動
    let addr = SocketAddr::from(([0, 0, 0, 0], config.server_port));
    tracing::info!("listening on {}", addr);
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();

    Ok(())
}
