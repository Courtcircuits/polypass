use uuid::Uuid;

use crate::{auth::{AuthStrategy, SigninRequest}, user::User};

pub struct PlainStrategy {} 

impl AuthStrategy for PlainStrategy {
    fn register(&self, credentials: SigninRequest) -> User {
        User {
            user_id: Uuid::new_v4(),
            algorithm: credentials.alg,
            username: credentials.username,
            password: credentials.password,
            salt: "".to_string()
        }
    }
    fn authenticate(&self, user: User, credentials: SigninRequest) -> bool {
        user.password == credentials.password
    }
}
