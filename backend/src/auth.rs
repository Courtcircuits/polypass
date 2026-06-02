use axum::{Json, extract::State};
use serde::{Deserialize, Serialize};
use std::convert::TryFrom;

use crate::{
    app::App,
    argon2::Argon2Strategy,
    bcrypt::BcryptStrategy,
    error::ApiError,
    md5::Md5Strategy,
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
        println!("{}", s);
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
    pub user: User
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
