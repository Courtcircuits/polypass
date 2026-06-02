use std::time::SystemTime;

use base64::prelude::*;
use rand::RngExt;
use sha2::{Digest, Sha256};
use uuid::Uuid;

use crate::{
    auth::{AuthResult, AuthStrategy, SigninRequest},
    user::User,
};

pub struct Sha256Strategy {}

fn gen_salt(length: usize) -> String {
    const CHARSET: &[u8] = b" !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~";
    let mut rng = rand::rng();
    (0..length)
        .map(|_| {
            let idx = rng.random_range(0..CHARSET.len());
            CHARSET[idx] as char
        })
        .collect()
}

impl AuthStrategy for Sha256Strategy {
    fn register(&self, credentials: SigninRequest) -> User {
        let salt = gen_salt(10);
        let digest = &Sha256::digest(format!("{}.{}", credentials.password, salt))[..];
        User {
            user_id: Uuid::new_v4(),
            algorithm: credentials.alg,
            username: credentials.username,
            password: BASE64_STANDARD.encode(digest),
            salt,
        }
    }
    fn authenticate(&self, user: User, credentials: SigninRequest) -> AuthResult {
        let now = SystemTime::now();
        let digest = &Sha256::digest(format!("{}.{}", credentials.password, user.salt))[..];
        let authenticated = user.password == BASE64_STANDARD.encode(digest);
        let elapsed: u128 = now.elapsed().unwrap().as_nanos();
        AuthResult {
            authenticated,
            took: elapsed,
            user
        }
    }
}
