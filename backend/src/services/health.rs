use crate::entities::health::ReadinessResponse;
use crate::error::AppError;
use crate::infrastructure::ping_database;
use crate::state::HealthState;
use std::collections::HashMap;

/// リーディネスチェックを実行
pub async fn check_readiness(state: &HealthState) -> ReadinessResponse {
    // 非同期処理を並行実行
    let (db,) = tokio::join!(ping_database(&state.db_pool),);

    // チェック結果をハッシュマップに格納
    let mut checks = HashMap::new();
    checks.insert("database".to_string(), check_label(db));

    // 全てのチェックが成功したかどうかを判断
    let all_ok = checks.values().all(|s| s == "ok");
    let status = if all_ok {
        "ok".into()
    } else {
        "degraded".into()
    };
    // リーディネスレスポンスを返す
    ReadinessResponse { status, checks }
}

/// チェック結果のラベルを取得
fn check_label(result: Result<(), AppError>) -> String {
    if result.is_ok() {
        "ok".into()
    } else {
        "error".into()
    }
}
