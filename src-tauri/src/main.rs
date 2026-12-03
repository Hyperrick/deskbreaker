#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod capture;
mod updates;
fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            capture::has_screen_capture_access,
            capture::list_capture_displays,
            capture::capture_display,
            capture::prepare_display_capture,
            capture::open_screen_capture_settings,
            capture::restart_for_screen_access,
            updates::open_latest_release,
            capture::should_resume_screen_setup
        ])
        .run(tauri::generate_context!())
        .expect("failed to start Deskbreaker");
}
