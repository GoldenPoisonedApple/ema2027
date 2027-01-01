use sqlx::types::ipnetwork::IpNetwork;
use time::OffsetDateTime;
use uuid::Uuid;

pub const MAX_USER_NAME_LENGTH: usize = 20;
pub const MAX_CONTENT_LENGTH: usize = 100;
pub const MAX_BEST_BUY_URL_LENGTH: usize = 2048;
pub const MAX_BEST_BUY_DESCRIPTION_LENGTH: usize = 140;

// /// 絵馬ユーザー名 new_typeパターン
// #[derive(Debug, Clone)]
// pub struct EmaUserName(String);
// impl EmaUserName {
//     pub fn try_new(value: String) -> Result<Self, AppError> {
//         if value.chars().count() > MAX_USER_NAME_LENGTH {
//             return Err(AppError::Validation(format!(
//                 "User name must be {} chars or less",
//                 MAX_USER_NAME_LENGTH
//             )));
//         }
//         Ok(Self(value))
//     }
// }
// /// Deref: 参照を&strに変換する
// /// AsRefと違って暗黙的に変換できる
// impl Deref for EmaUserName {
//     type Target = str;

//     fn deref(&self) -> &Self::Target {
//         &self.0
//     }
// }

macro_rules! bounded_string_newtype {
    // vis: visibility: pubなどのvisibilityを指定
    // name: identifier: 型名
    // max: expression: 式 定数やリテラル用
    // err: literal: 文字列リテラル、format!向け
    ($vis:vis $name:ident, $max:expr, $err:literal) => {
        #[derive(Debug, Clone)]
        $vis struct $name(String);
        impl $name {
            pub fn try_new(value: String) -> Result<Self, crate::error::AppError> {
                if value.chars().count() > $max {
                    return Err(crate::error::AppError::Validation(
                        format!($err, $max),
                    ));
                }
                Ok(Self(value))
            }
        }
        impl std::ops::Deref for $name {
            type Target = str;
            fn deref(&self) -> &Self::Target {
                &self.0
            }
        }
    };
}
bounded_string_newtype!(pub EmaUserName, MAX_USER_NAME_LENGTH, "User name must be {} chars or less");
bounded_string_newtype!(pub EmaContent, MAX_CONTENT_LENGTH, "Content must be {} chars or less");
bounded_string_newtype!(pub EmaBestBuyUrl, MAX_BEST_BUY_URL_LENGTH, "Best buy URL must be {} chars or less");
bounded_string_newtype!(pub EmaBestBuyDescription, MAX_BEST_BUY_DESCRIPTION_LENGTH, "Best buy description must be {} chars or less");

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

    /// ベストバイのURL
    pub bestbuy_url: EmaBestBuyUrl,
    /// ベストバイの説明
    pub bestbuy_description: EmaBestBuyDescription,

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
