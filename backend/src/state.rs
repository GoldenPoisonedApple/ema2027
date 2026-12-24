use crate::repositories::ema::EmaRepository;
use crate::services::ema::EmaService;

use axum::extract::FromRef;
use sqlx::PgPool;
use std::sync::Arc;

// DIコンテナの役割を果たす
/// AppState: アプリケーションの状態を保持する
#[derive(Clone)]

pub struct AppState {
    /// 実験サービス
    // Serviceを#[derive(Clone)]で実装しても良いが、Cloneコストがあるので、Arc(可変アクセスを持たない)
    // リポジトリの中身は全てArcでラップされているので
    pub ema_service: Arc<EmaService<EmaRepository>>,
}

// #[derive(FromRef)]で生成されるやつ
// forの型を要求されたときに生成する
// From: 所有権を消費
// FromRef: 所有権を保持しクローン
impl FromRef<AppState> for Arc<EmaService<EmaRepository>> {
    fn from_ref(app: &AppState) -> Self {
        app.ema_service.clone()
    }
}

/// ヘルスチェックの状態を保持する
#[derive(Clone)]
pub struct HealthState {
    pub db_pool: PgPool,
}
