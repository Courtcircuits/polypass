use uuid::Uuid;

use crate::{
    auth::{AuthStrategy, SigninRequest},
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
    fn authenticate(&self, user: User, credentials: SigninRequest) -> bool {
        let digest = md5::compute(credentials.password);
        user.password == format!("{:x}", digest)
    }
}
