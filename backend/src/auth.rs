use axum::{
    Json,
    extract::{Query, State},
};
use serde::{Deserialize, Serialize};
use std::convert::TryFrom;
use uuid::Uuid;

use crate::{
    app::App,
    argon2::Argon2Strategy,
    bcrypt::BcryptStrategy,
    error::ApiError,
    md5::Md5Strategy,
    opaque::{LoginState, OpaqueSignupRequest, OpaqueSignupResponse, OpaqueStrategy},
    plain::PlainStrategy,
    sha256::Sha256Strategy,
    user::{User, UserError, UserModel},
};

#[derive(Deserialize, Clone, Serialize)]
pub enum Algorithm {
    PLAIN,
    SHA256,
    MD5,
    BCRYPT,
    ARGON2,
    OPAQUE,
}

impl Algorithm {
    fn register(&self, credentials: SigninRequest, pepper: String) -> User {
        match self {
            Algorithm::PLAIN => (PlainStrategy {}).register(credentials),
            Algorithm::SHA256 => (Sha256Strategy {}).register(credentials),
            Algorithm::MD5 => (Md5Strategy {}).register(credentials),
            Algorithm::BCRYPT => (BcryptStrategy { pepper }).register(credentials),
            Algorithm::ARGON2 => (Argon2Strategy { pepper }).register(credentials),
            Algorithm::OPAQUE => todo!(),
        }
    }

    fn authenticate(&self, user: User, credentials: SigninRequest, pepper: String) -> AuthResult {
        match self {
            Algorithm::PLAIN => (PlainStrategy {}).authenticate(user, credentials),
            Algorithm::SHA256 => (Sha256Strategy {}).authenticate(user, credentials),
            Algorithm::MD5 => (Md5Strategy {}).authenticate(user, credentials),
            Algorithm::BCRYPT => (BcryptStrategy { pepper }).authenticate(user, credentials),
            Algorithm::ARGON2 => (Argon2Strategy { pepper }).authenticate(user, credentials),
            Algorithm::OPAQUE => todo!(),
        }
    }
}

impl TryFrom<String> for Algorithm {
    type Error = String;

    fn try_from(s: String) -> Result<Self, Self::Error> {
        match s.to_lowercase().as_str() {
            "plain" => Ok(Algorithm::PLAIN),
            "sha256" => Ok(Algorithm::SHA256),
            "md5" => Ok(Algorithm::MD5),
            "bcrypt" => Ok(Algorithm::BCRYPT),
            "argon2" => Ok(Algorithm::ARGON2),
            "opaque" => Ok(Algorithm::OPAQUE),
            _ => Err(format!("Invalid algorithm string: {}", s)),
        }
    }
}

impl ToString for Algorithm {
    fn to_string(&self) -> String {
        match self {
            Algorithm::PLAIN => "plain".to_string(),
            Algorithm::SHA256 => "sha256".to_string(),
            Algorithm::MD5 => "md5".to_string(),
            Algorithm::BCRYPT => "bcrypt".to_string(),
            Algorithm::ARGON2 => "argon2".to_string(),
            Algorithm::OPAQUE => "opaque".to_string(),
        }
    }
}

#[derive(Deserialize)]
pub struct SigninRequest {
    pub alg: Algorithm,
    pub password: String,
    pub username: String,
}

#[derive(Deserialize)]
pub struct OpaqueSigninRequest {
    pub state: String,
    pub finish_login_request: String,
}

pub async fn post_signup(
    State(app): State<App>,
    Json(payload): Json<SigninRequest>,
) -> Result<Json<User>, ApiError> {
    let user = payload
        .alg
        .clone()
        .register(payload, app.get_config().pepper.clone());
    app.get_user_service()
        .pool
        .create_user(&user)
        .await
        .map_err(|e| match e {
            UserError::UserCreationError => {
                ApiError::InternalServerError("Failed to create user".to_string())
            }
            UserError::UserFetchError => {
                ApiError::InternalServerError("Failed to fetch user".to_string())
            }
            UserError::UserNotFoundError => ApiError::BadRequest("Failed to find user".to_string()),
        })?;
    Ok(Json(user))
}

#[derive(Serialize)]
pub struct AuthResult {
    pub authenticated: bool,
    pub took: u128,
    pub user: User,
}

#[derive(Deserialize)]
pub struct LeakParams {
    pub algorithm: Option<Algorithm>,
    pub page: i64,
    pub per_page: i64,
}

pub trait AuthStrategy {
    fn register(&self, credentials: SigninRequest) -> User;
    fn authenticate(&self, user: User, credentials: SigninRequest) -> AuthResult;
}

pub async fn post_signin(
    State(app): State<App>,
    Json(payload): Json<SigninRequest>,
) -> Result<Json<AuthResult>, ApiError> {
    let username = payload.username.clone();
    let password = payload.password.clone();
    let algorithm = payload.alg.clone();
    let user = app
        .get_user_service()
        .pool
        .get_user(username, algorithm.clone())
        .await
        .map_err(|e| match e {
            UserError::UserCreationError => {
                ApiError::InternalServerError("Failed to create user".to_string())
            }
            UserError::UserFetchError => {
                ApiError::InternalServerError("Failed to fetch user".to_string())
            }
            UserError::UserNotFoundError => {
                ApiError::Unauthorized("Credentials not found".to_string())
            }
        })?;

    let credentials = SigninRequest {
        alg: payload.alg,
        password,
        username: payload.username,
    };
    let auth_result = algorithm.authenticate(user, credentials, app.get_config().pepper.clone());

    if auth_result.authenticated {
        Ok(Json(auth_result))
    } else {
        Err(ApiError::Unauthorized("Bad credentials".to_string()))
    }
}

pub async fn get_users(
    State(app): State<App>,
    alg: Query<LeakParams>,
) -> Result<Json<Vec<User>>, ApiError> {
    let params: LeakParams = alg.0;

    let users = app
        .get_user_service()
        .pool
        .get_users(params.algorithm, Some(params.per_page), Some(params.page))
        .await
        .map_err(|e| match e {
            UserError::UserCreationError => {
                ApiError::InternalServerError("Failed to create user".to_string())
            }
            UserError::UserFetchError => {
                ApiError::InternalServerError("Failed to fetch user".to_string())
            }
            UserError::UserNotFoundError => {
                ApiError::Unauthorized("Credentials not found".to_string())
            }
        })?;

    Ok(Json(users))
}

pub async fn post_start_opaque_registration(
    State(_): State<App>,
    Json(payload): Json<OpaqueSignupRequest>,
) -> Result<Json<OpaqueSignupResponse>, ApiError> {
    let strategy = OpaqueStrategy::new();
    let registration_record =
        strategy.start_registration(payload.blinded_credentials, payload.username.clone());
    Ok(Json(registration_record))
}

#[derive(Serialize, Deserialize)]
pub struct OpaqueFinishSignupRequest {
    pub username: String,
    pub registration_record: String,
}

pub async fn post_finish_opaque_registration(
    State(app): State<App>,
    Json(payload): Json<OpaqueFinishSignupRequest>,
) -> Result<Json<User>, ApiError> {
    let strategy = OpaqueStrategy::new();
    let user = strategy.register(payload);
    app.get_user_service()
        .pool
        .create_user(&user)
        .await
        .map_err(|e| match e {
            UserError::UserCreationError => {
                ApiError::InternalServerError("Failed to create user".to_string())
            }
            UserError::UserFetchError => {
                ApiError::InternalServerError("Failed to fetch user".to_string())
            }
            UserError::UserNotFoundError => ApiError::BadRequest("Failed to find user".to_string()),
        })?;

    Ok(Json(user))
}

#[derive(Serialize, Deserialize)]
pub struct OpaqueStartSigninRequest {
    pub username: String,
    pub start_login_request: String,
}

pub async fn post_start_opaque_login(
    State(app): State<App>,
    Json(payload): Json<OpaqueStartSigninRequest>,
) -> Result<Json<LoginState>, ApiError> {
    let strategy = OpaqueStrategy::new();
    let username = payload.username.clone();
    let user = app
        .get_user_service()
        .pool
        .get_user(username.clone(), Algorithm::OPAQUE)
        .await
        .map_err(|e| match e {
            UserError::UserCreationError => {
                ApiError::InternalServerError("Failed to create user".to_string())
            }
            UserError::UserFetchError => {
                ApiError::InternalServerError("Failed to fetch user".to_string())
            }
            UserError::UserNotFoundError => {
                ApiError::Unauthorized("Credentials not found".to_string())
            }
        })?;
    let res = strategy.start_login(payload.start_login_request, user, username);

    Ok(Json(res))
}

pub async fn post_finish_opaque_login(
    State(_app): State<App>,
    Json(payload): Json<OpaqueSigninRequest>
) -> Result<(), ApiError> {
    let strategy = OpaqueStrategy::new();
    strategy.authenticate(payload)
}
