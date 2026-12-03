#[tauri::command]
pub async fn open_latest_release() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let status = std::process::Command::new("/usr/bin/open")
            .arg("https://github.com/Hyperrick/deskbreaker/releases/latest")
            .status()
            .map_err(|error| error.to_string())?;
        if status.success() {
            Ok(())
        } else {
            Err("Could not open the release page".into())
        }
    }
    #[cfg(not(target_os = "macos"))]
    Err("Opening the release page is unavailable on this platform".into())
}
