use base64::Engine;
use base64::prelude::BASE64_URL_SAFE_NO_PAD;
use opaque_ke::rand::rngs::OsRng;
use opaque_ke::{
    CipherSuite, CredentialFinalization, CredentialRequest, RegistrationRequest,
    RegistrationUpload, ServerLogin, ServerLoginParameters, ServerRegistration, ServerSetup,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::auth::{Algorithm, OpaqueFinishSignupRequest, OpaqueSigninRequest};
use crate::error::ApiError;
use crate::{
    auth::{AuthResult},
    user::User,
};
use opaque_ke::argon2::Argon2;

pub struct DefaultCipherSuite;

impl CipherSuite for DefaultCipherSuite {
    type OprfCs = opaque_ke::Ristretto255;
    type KeyExchange = opaque_ke::TripleDh<opaque_ke::Ristretto255, sha2::Sha512>;

    type Ksf = Argon2<'static>;
}

pub struct OpaqueStrategy {
    server_setup: ServerSetup<DefaultCipherSuite>,
}

#[derive(Deserialize)]
pub struct OpaqueSignupRequest{
    pub username: String,
    pub blinded_credentials: String
}

impl OpaqueStrategy {
    pub fn register(&self, credentials: OpaqueFinishSignupRequest) -> User {
        println!("{}", credentials.registration_record);
        let message = BASE64_URL_SAFE_NO_PAD.decode(credentials.registration_record).unwrap();
        let password_file = ServerRegistration::finish(
            RegistrationUpload::<DefaultCipherSuite>::deserialize(&message).unwrap(),
        );
        println!("{:#?}", password_file);
        let serialized = BASE64_URL_SAFE_NO_PAD.encode(password_file.serialize());

        User {
            password: serialized,
            user_id: Uuid::new_v4(),
            algorithm: Algorithm::OPAQUE,
            username: credentials.username,
            salt: "".to_string(),
        }
    }

    pub fn authenticate(&self,  credentials: OpaqueSigninRequest) -> Result<(), ApiError> {
        let credential_finalization_bytes = BASE64_URL_SAFE_NO_PAD.decode(credentials.finish_login_request).unwrap();
        let state = hex::decode(credentials.state).unwrap();
        let server_login_finish_result: ServerLogin<DefaultCipherSuite> =
            ServerLogin::<DefaultCipherSuite>::deserialize(&state).unwrap();

        let server_login_finish_result = server_login_finish_result
            .finish(
                CredentialFinalization::deserialize(&credential_finalization_bytes).unwrap(),
                ServerLoginParameters::default(),
            )
            .map_err(|e| ApiError::Unauthorized(e.to_string()))?;

        let session_key = server_login_finish_result.session_key;
        println!("{}", BASE64_URL_SAFE_NO_PAD.encode(&session_key));
        Ok(())

    }
}

#[derive(Serialize)]
pub struct LoginState {
    #[serde(rename = "serverLoginState")]
    state: String,
    #[serde(rename = "loginResponse")]
    message: String,
}

#[derive(Serialize, Deserialize)]
pub struct OpaqueSignupResponse {
    pub registration_record: String
}

impl OpaqueStrategy {
    pub fn new() -> Self {
        let mut rng = OsRng;
        let server_setup = ServerSetup::<DefaultCipherSuite>::new(&mut rng);
        Self { server_setup }
    }

    pub fn start_registration(&self, registration_request: String, username: String) -> OpaqueSignupResponse {
        let registration_request_bytes = BASE64_URL_SAFE_NO_PAD.decode(registration_request).unwrap();
        let server_registration_start_result = ServerRegistration::<DefaultCipherSuite>::start(
            &self.server_setup,
            RegistrationRequest::deserialize(&registration_request_bytes).unwrap(),
            username.as_bytes(),
        )
        .unwrap();
        let registration_response_bytes = server_registration_start_result.message.serialize();
        OpaqueSignupResponse{
            registration_record: BASE64_URL_SAFE_NO_PAD.encode(registration_response_bytes)
        }
    }

    pub fn start_login(&self, registration_record: String, user: User, username: String) -> LoginState {
        let credential_request_bytes = BASE64_URL_SAFE_NO_PAD.decode(registration_record).unwrap();
        let password_file = BASE64_URL_SAFE_NO_PAD.decode(user.password).unwrap();
        let password_file = ServerRegistration::<DefaultCipherSuite>::deserialize(&password_file).unwrap();

        let mut server_rng = OsRng;
        let server_login_start_result = ServerLogin::start(
            &mut server_rng,
            &self.server_setup,
            Some(password_file),
            CredentialRequest::deserialize(&credential_request_bytes).unwrap(),
            username.as_bytes(),
            ServerLoginParameters::default(),
        )
        .unwrap();

        let credential_response_bytes = server_login_start_result.message.serialize();

        let login_state = server_login_start_result.state.serialize();
        LoginState {
            message: BASE64_URL_SAFE_NO_PAD.encode(credential_response_bytes),
            state: BASE64_URL_SAFE_NO_PAD.encode(login_state),
        }
    }
}
