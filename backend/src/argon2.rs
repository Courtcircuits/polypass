use std::time::SystemTime;

use ::argon2::Argon2;
use argon2::{PasswordHash, PasswordHasher, PasswordVerifier, password_hash::SaltString};
use base64::prelude::*;
use hmac::{Hmac, KeyInit, Mac};
use sha2::Sha256;
use uuid::Uuid;

use crate::{
    auth::{AuthResult, AuthStrategy, SigninRequest},
    salt::gen_salt,
    user::User,
};

pub struct Argon2Strategy {
    pub pepper: String,
}

type HmacSha256 = Hmac<Sha256>;

impl AuthStrategy for Argon2Strategy {
    fn register(&self, credentials: SigninRequest) -> User {
        let salt = {
            let input: &str = &gen_salt(12);
            let b64_input = &BASE64_STANDARD.encode(input);
            SaltString::from_b64(b64_input).unwrap()
        };
        // uses Argon2id v19
        let argon2 = Argon2::default();

        let mut mac = HmacSha256::new_from_slice(self.pepper.as_bytes()).unwrap();
        mac.update(credentials.password.as_bytes());
        let result = mac.finalize();

        let digest = argon2
            .hash_password(result.as_bytes(), &salt)
            .unwrap()
            .to_string();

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

        let parsed_hash = PasswordHash::new(&user.password).unwrap();

        let authenticated = Argon2::default()
            .verify_password(result.as_bytes(), &parsed_hash)
            .is_ok();

        let elapsed: u128 = now.elapsed().unwrap().as_nanos();
        AuthResult {
            authenticated,
            took: elapsed,
            user
        }
    }
}
