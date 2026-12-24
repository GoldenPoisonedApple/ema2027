use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use utoipa::ToSchema;

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct LivenessResponse {
    /// 常に "ok"
    #[schema(example = "ok")]
    pub status: String, // "ok"
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct ReadinessResponse {
    /// "ok" または "degraded"
    #[schema(example = "ok")]
    pub status: String, // "ok" | "degraded"
    /// 依存コンポーネントの状態。キーは "database"、値は "ok" または "error"
    pub checks: HashMap<String, String>, // "database" -> "ok" | "error"
}
