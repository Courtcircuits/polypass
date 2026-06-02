use std::time::SystemTime;

use ::bcrypt::{DEFAULT_COST, hash, verify};
use base64::prelude::*;
use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use uuid::Uuid;

use crate::{
    auth::{AuthResult, AuthStrategy, SigninRequest},
    user::User,
};

pub struct BcryptStrategy {
    pub pepper: String,
}

type HmacSha256 = Hmac<Sha256>;

impl AuthStrategy for BcryptStrategy {
    fn register(&self, credentials: SigninRequest) -> User {
        // default cost is 12
        let mut mac = HmacSha256::new_from_slice(self.pepper.as_bytes()).unwrap();
        mac.update(credentials.password.as_bytes());
        let result = mac.finalize();
        let mac_bytes = BASE64_STANDARD.encode(result.as_bytes());

        let digest = hash(mac_bytes, DEFAULT_COST).unwrap();

        User {
            user_id: Uuid::new_v4(),
            algorithm: credentials.alg,
            username: credentials.username,
            password: digest,
            // salt is contained within the hash directly
            salt: "".to_string(),
        }
    }

    fn authenticate(&self, user: User, credentials: SigninRequest) -> AuthResult {
        let now = SystemTime::now();
        let mut mac = HmacSha256::new_from_slice(self.pepper.as_bytes()).unwrap();
        mac.update(credentials.password.as_bytes());
        let result = mac.finalize();
        let mac_bytes = BASE64_STANDARD.encode(result.as_bytes());

        let authenticated = verify(mac_bytes, &user.password).unwrap();
        let elapsed: u128 = now.elapsed().unwrap().as_nanos();
        AuthResult {
            authenticated,
            took: elapsed,
            user
        }
    }
}
