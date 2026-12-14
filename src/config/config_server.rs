use super::*;
use crate::routes::*;
use axum::{routing::get, Router};

pub trait Server {
    fn server_get_address(&mut self) -> String;
    fn server_create_route() -> Router;
    async fn server_create_app(&mut self);
    async fn server_create_listener(&mut self) -> tokio::net::TcpListener;
}

impl Server for Config {
    fn server_get_address(&mut self) -> String {
        if self.network.stage == "dev" {
            self.status.is_enabled = Some(true);

            println!(
                "[Success] Server started on: \nhttp://{}:{}",
                self.network.ip, self.network.port
            )
        } else if self.network.stage == "prod" {
            self.status.is_enabled = Some(true);
            print!(
                "[Success] Server started on: \nhttp://{}:{}",
                self.network.ip, self.network.port
            )
        } else {
            self.status.is_enabled = Some(false);
            println!("[Error] Server is not started. \nIssue with IP/PORT of server")
        }

        Config::format_address(&self.network.ip, &self.network.port)
    }

    fn server_create_route() -> Router {
        Router::new()
            .route("/api", get(list_api))
            .route(
                "/api/waitlist",
                axum::routing::post(join_waitlist)
                    .layer(axum::extract::DefaultBodyLimit::max(1024)),
            )
            .fallback_service(
                tower_http::services::ServeDir::new("frontend/public").precompressed_gzip(),
            )
    }

    async fn server_create_listener(&mut self) -> tokio::net::TcpListener {
        let server_address = self.server_get_address();

        tokio::net::TcpListener::bind(server_address).await.unwrap()
    }

    async fn server_create_app(&mut self) {
        axum::serve(
            self.server_create_listener().await,
            Config::server_create_route(),
        )
        .await
        .unwrap();
    }
}
