use std::sync::Arc;

use clap::Parser;

use crate::{app::App, config::Config, http::serve, router::root, user::UserService};

pub mod app;
pub mod auth;
pub mod config;
pub mod error;
pub mod http;
pub mod plain;
pub mod md5;
pub mod router;
pub mod sign_in;
pub mod user;
pub mod sha256;
pub mod bcrypt;
pub mod argon2;
pub mod salt;
pub mod opaque;

#[tokio::main]
async fn main() {
    dotenv::dotenv().ok();

    let config = Arc::new(Config::parse());

    let pool = sqlx::PgPool::connect(&config.database_url).await.unwrap();
    let user_service = UserService::new(Arc::new(pool));

    let app_wrapper = App::new(user_service, config.clone());

    let router = root(app_wrapper, config.clone()).await.unwrap();
    let _ = serve(router, config).await.unwrap();
}
