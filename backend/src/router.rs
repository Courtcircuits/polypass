use std::sync::Arc;

use axum::{Router, routing::post};

use crate::{app::App, auth::{post_signin, post_signup}, config::Config, error::ApiError, http::default_cors_layer};

pub async fn root(app: App, config: Arc<Config>) -> Result<Router, ApiError> {
    let origins = config.origins.clone();

    Ok(Router::new()
        .route("/sign-in", post(post_signin))
        .route("/sign-up", post(post_signup))
        .with_state(app)
        .layer(default_cors_layer(&origins)?))
}
