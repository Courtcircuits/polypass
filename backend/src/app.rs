use std::sync::Arc;

use crate::{config::Config, user::UserService};

#[derive(Clone)]
pub struct App {
    pub user_service: UserService,
    pub config: Arc<Config>,
}

impl App {
    pub fn new(user_service: UserService, config: Arc<Config>) -> Self {
        Self { user_service, config }
    }

    pub fn get_user_service(&self) -> UserService {
        self.user_service.clone()
    }

    pub fn get_config(&self) -> Arc<Config> {
        self.config.clone()
    }
}
