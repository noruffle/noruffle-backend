use axum::{http::StatusCode, Json};
use tokio::{fs, io::AsyncWriteExt, sync::Mutex};

pub async fn list_api() -> &'static str {
    "Api List"
}

#[derive(serde::Deserialize)]
pub struct Signup {
    email: String,
}

fn normalize_email(input: &str) -> Option<String> {
    let email = input.trim().to_ascii_lowercase();
    let (name, domain) = email.split_once('@')?;
    let valid = email.len() <= 254
        && (1..=64).contains(&name.len())
        && !name.starts_with('.')
        && !name.ends_with('.')
        && !name.contains("..")
        && name
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b".!#$%&'*+-/=?^_`{|}~".contains(&c))
        && domain.contains('.')
        && domain.split('.').all(|label| {
            (1..=63).contains(&label.len())
                && !label.starts_with('-')
                && !label.ends_with('-')
                && label
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || c == b'-')
        });
    valid.then_some(email)
}

// A small, single-process waitlist. Keep addresses outside the static file tree.
async fn store_email(directory: &std::path::Path, email: &str) -> std::io::Result<()> {
    static LOCK: Mutex<()> = Mutex::const_new(());
    let _guard = LOCK.lock().await;
    fs::create_dir_all(directory).await?;
    let path = directory.join("waitlist.txt");
    let mut options = fs::OpenOptions::new();
    #[cfg(unix)]
    options.mode(0o600);
    let mut file = options.append(true).create(true).open(&path).await?;
    let entries = fs::read_to_string(path).await?;
    if !entries.lines().any(|entry| entry == email) {
        file.write_all(format!("{email}\n").as_bytes()).await?;
        file.sync_data().await?;
    }
    Ok(())
}

pub async fn join_waitlist(Json(signup): Json<Signup>) -> Result<StatusCode, StatusCode> {
    let email = normalize_email(&signup.email).ok_or(StatusCode::UNPROCESSABLE_ENTITY)?;
    store_email(std::path::Path::new("data"), &email)
        .await
        .map_err(|error| {
            eprintln!("Waitlist storage error: {error}");
            StatusCode::SERVICE_UNAVAILABLE
        })?;
    Ok(StatusCode::NO_CONTENT)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn addresses() {
        assert_eq!(
            normalize_email(" A+tag@Example.ORG ").as_deref(),
            Some("a+tag@example.org")
        );
        for invalid in [
            "",
            "a@",
            "a@b",
            "a..b@b.io",
            "a@-b.io",
            "a@b.c\nx@y.io",
            "a@b..io",
            "x@@y.io",
        ] {
            assert_eq!(normalize_email(invalid), None);
        }
    }

    #[tokio::test]
    async fn concurrent_signups_are_idempotent() {
        let path = std::env::temp_dir().join(format!("noruffle-test-{}", rand::random::<u64>()));
        let signup = || store_email(&path, "demo@example.org");
        tokio::try_join!(signup(), signup(), store_email(&path, "other@example.org")).unwrap();
        let data = fs::read_to_string(path.join("waitlist.txt")).await.unwrap();
        let mut lines: Vec<_> = data.lines().collect();
        lines.sort_unstable();
        assert_eq!(lines, ["demo@example.org", "other@example.org"]);
        fs::remove_dir_all(path).await.unwrap();
    }
}
