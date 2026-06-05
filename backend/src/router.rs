use std::sync::Arc;

use axum::{Router, routing::{get, post}};

use crate::{app::App, auth::{get_users, post_finish_opaque_login, post_finish_opaque_registration, post_signin, post_signup, post_start_opaque_login, post_start_opaque_registration}, config::Config, error::ApiError, http::default_cors_layer};

pub async fn root(app: App, config: Arc<Config>) -> Result<Router, ApiError> {
    let origins = config.origins.clone();

    Ok(Router::new()
        .route("/sign-in", post(post_signin))
        .route("/sign-up", post(post_signup))
        .route("/users", get(get_users))
        .route("/opaque/sign-up/start", post(post_start_opaque_registration))
        .route("/opaque/sign-up/finish", post(post_finish_opaque_registration))
        .route("/opaque/sign-in/start", post(post_start_opaque_login))
        .route("/opaque/sign-in/finish", post(post_finish_opaque_login))
        .with_state(app)
        .layer(default_cors_layer(&origins)?))
}
