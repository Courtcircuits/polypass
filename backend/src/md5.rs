use std::time::SystemTime;

use uuid::Uuid;

use crate::{
    auth::{AuthResult, AuthStrategy, SigninRequest},
    user::User,
};

pub struct Md5Strategy {}

impl AuthStrategy for Md5Strategy {
    fn register(&self, credentials: SigninRequest) -> User {
        let digest = md5::compute(credentials.password);
        User {
            user_id: Uuid::new_v4(),
            algorithm: credentials.alg,
            username: credentials.username,
            password: format!("{:x}", digest),
            salt: "".to_string(),
        }
    }
    fn authenticate(&self, user: User, credentials: SigninRequest) -> AuthResult {
        let now = SystemTime::now();
        let digest = md5::compute(credentials.password);
        let authenticated = user.password == format!("{:x}", digest);
        let elapsed: u128 = now.elapsed().unwrap().as_nanos();
        AuthResult {
            authenticated,
            took: elapsed,
            user
        }
    }
}
