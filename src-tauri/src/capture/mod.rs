use serde::Serialize;
use tauri::ipc::Response;

#[derive(Serialize)]
pub struct DisplayInfo {
    id: u32,
    width: u32,
    height: u32,
}

#[cfg(target_os = "macos")]
mod macos;

/// Check access without displaying a system permission prompt.
#[tauri::command]
pub fn has_screen_capture_access() -> bool {
    #[cfg(target_os = "macos")]
    return macos::has_permission();
    #[cfg(not(target_os = "macos"))]
    false
}

/// Relaunch after the user has changed the macOS screen-capture permission.
#[tauri::command]
pub fn restart_for_screen_access(app: tauri::AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let executable = std::env::current_exe().map_err(|_| "capture.restart".to_string())?;
        let bundle = executable
            .parent()
            .and_then(|macos| macos.parent())
            .and_then(|contents| contents.parent())
            .filter(|path| path.extension().is_some_and(|ext| ext == "app"))
            .ok_or("capture.restart")?;
        let status = std::process::Command::new("/usr/bin/open")
            .arg("-n")
            .arg(bundle)
            .arg("--args")
            .arg("--resume-screen-setup")
            .status()
            .map_err(|_| "capture.restart".to_string())?;
        if !status.success() {
            return Err("capture.restart".into());
        }
        app.exit(0);
        Ok(())
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app;
        Err("capture.unavailable".into())
    }
}

/// The restart marker contains no capture or user data.
#[tauri::command]
pub fn should_resume_screen_setup() -> bool {
    std::env::args_os().any(|arg| arg == "--resume-screen-setup")
}

#[tauri::command]
pub async fn open_screen_capture_settings() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        let status = std::process::Command::new("open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture")
            .status()
            .map_err(|_| "capture.settings".to_string())?;
        if status.success() {
            Ok(())
        } else {
            Err("capture.settings".into())
        }
    }
    #[cfg(not(target_os = "macos"))]
    Err("capture.unavailable".into())
}

#[tauri::command]
pub async fn list_capture_displays() -> Result<Vec<DisplayInfo>, String> {
    #[cfg(target_os = "macos")]
    return tauri::async_runtime::spawn_blocking(macos::list_displays)
        .await
        .map_err(|_| "capture.failed".to_string())?;
    #[cfg(not(target_os = "macos"))]
    Err("capture.unavailable".into())
}

#[tauri::command]
pub async fn capture_display(display_id: u32) -> Result<Response, String> {
    #[cfg(target_os = "macos")]
    return tauri::async_runtime::spawn_blocking(move || macos::capture(display_id))
        .await
        .map_err(|_| "capture.failed".to_string())?
        .map(Response::new);
    #[cfg(not(target_os = "macos"))]
    {
        let _ = display_id;
        Err("capture.unavailable".into())
    }
}

#[tauri::command]
pub async fn prepare_display_capture(display_id: u32) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    return tauri::async_runtime::spawn_blocking(move || macos::prepare_capture(display_id))
        .await
        .map_err(|_| "capture.failed".to_string())?;
    #[cfg(not(target_os = "macos"))]
    {
        let _ = display_id;
        Err("capture.unavailable".into())
    }
}
