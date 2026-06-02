use std::sync::Arc;

use serde::Serialize;
use sqlx::{PgPool, types::Uuid};

use crate::auth::Algorithm;

#[derive(Serialize)]
pub struct User {
    #[serde(skip)]
    pub user_id: Uuid,
    pub username: String,
    pub password: String,
    pub salt: String,
    pub algorithm: Algorithm,
}

pub enum UserError {
    UserCreationError,
    UserFetchError,
    UserNotFoundError,
}

pub trait UserModel {
    fn create_user(&self, user: &User) -> impl Future<Output = Result<(), UserError>>;
    fn get_user(&self, username: String, algorithm: Algorithm) -> impl Future<Output = Result<User, UserError>>;
}

impl UserModel for PgPool {
    async fn create_user(&self, user: &User) -> Result<(), UserError> {
        sqlx::query!(
            "INSERT INTO users (user_id, username, password, algorithm, salt) VALUES ($1, $2, $3, $4, $5)",
            user.user_id,
            user.username,
            user.password,
            user.algorithm.to_string(),
            user.salt
        )
        .execute(self)
        .await
        .map_err(|_| UserError::UserCreationError)?;

        Ok(())
    }

    async fn get_user(&self, username: String, algorithm: Algorithm) -> Result<User, UserError> {
        let row = sqlx::query!(
            "SELECT user_id, username, password, algorithm, salt FROM users WHERE username = $1 AND algorithm=$2",
            username,
            algorithm.to_string()
        )
        .fetch_optional(self)
        .await
        .map_err(|e| {
            eprintln!("{:#?}", e);
            UserError::UserFetchError
        })?;
        if let Some(user) = row {
            Ok(User {
                user_id: user.user_id,
                username: user.username,
                password: user.password,
                algorithm: Algorithm::try_from(user.algorithm)
                    .map_err(|_| UserError::UserFetchError)?,
                salt: user.salt
            })
        } else {
            eprintln!("No user found");
            Err(UserError::UserNotFoundError)
        }
    }
}

#[derive(Clone)]
pub struct UserService {
    pub pool: Arc<PgPool>,
}

impl UserService {
    pub fn new(pool: Arc<PgPool>) -> Self {
        Self { pool }
    }
}
