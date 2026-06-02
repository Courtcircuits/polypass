use std::time::SystemTime;

use uuid::Uuid;

use crate::{
    auth::{AuthResult, AuthStrategy, SigninRequest},
    user::User,
};

pub struct PlainStrategy {}

impl AuthStrategy for PlainStrategy {
    fn register(&self, credentials: SigninRequest) -> User {
        User {
            user_id: Uuid::new_v4(),
            algorithm: credentials.alg,
            username: credentials.username,
            password: credentials.password,
            salt: "".to_string(),
        }
    }
    fn authenticate(&self, user: User, credentials: SigninRequest) -> AuthResult {
        let now = SystemTime::now();
        let authenticated = user.password == credentials.password;
        let elapsed: u128 = now.elapsed().unwrap().as_nanos();
        AuthResult {
            authenticated,
            took: elapsed,
            user
        }
    }
}
