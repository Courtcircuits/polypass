use clap::Parser;

#[derive(Parser, Default, Clone, Debug)]
#[clap(name = "polypass", version, about = "Demo for Polycloud")]
pub struct Config {
    #[clap(env, long, default_value = "3000", help = "Port to listen on")]
    pub port: u16,

    #[clap(
        env,
        long,
        default_value = "hackthecrous.com",
        help = "Allowed origins"
    )]
    pub origins: Vec<String>,

    #[clap(env, long, help = "Database URL")]
    pub database_url: String,


    #[clap(env, long, help = "Pepper")]
    pub pepper: String,
}
