use super::DisplayInfo;
use screencapturekit::prelude::*;
use screencapturekit::screenshot_manager::{CGImageExt, SCScreenshotManager};

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGPreflightScreenCaptureAccess() -> bool;
    fn CGRequestScreenCaptureAccess() -> bool;
    fn CGDisplayPixelsWide(display: u32) -> usize;
    fn CGDisplayPixelsHigh(display: u32) -> usize;
}

fn permission() -> bool {
    // The permission prompt is only triggered by an explicit frontend action.
    unsafe { CGPreflightScreenCaptureAccess() || CGRequestScreenCaptureAccess() }
}

pub fn has_permission() -> bool {
    unsafe { CGPreflightScreenCaptureAccess() }
}

pub fn list_displays() -> Result<Vec<DisplayInfo>, String> {
    if !permission() {
        return Err("capture.permission".into());
    }
    let content = SCShareableContent::get().map_err(|_| "capture.displays".to_string())?;
    let displays = content
        .displays()
        .into_iter()
        .map(|display| DisplayInfo {
            id: display.display_id(),
            width: display.width(),
            height: display.height(),
        })
        .collect::<Vec<_>>();
    if displays.is_empty() {
        return Err("capture.none".into());
    }
    Ok(displays)
}

pub fn prepare_capture(display_id: u32) -> Result<(), String> {
    // Exercise the same native capture API while the setup screen is visible.
    // Drop the small image without decoding it or passing it to the frontend.
    let config = SCStreamConfiguration::new().with_width(16).with_height(16);
    SCScreenshotManager::capture_image(&capture_filter(display_id)?, &config)
        .map(|_| ())
        .map_err(|_| "capture.permission".to_string())
}

fn capture_filter(display_id: u32) -> Result<SCContentFilter, String> {
    if !unsafe { CGPreflightScreenCaptureAccess() } {
        return Err("capture.permission".into());
    }
    let content = SCShareableContent::get().map_err(|_| "capture.displays".to_string())?;
    let display = content
        .displays()
        .into_iter()
        .find(|item| item.display_id() == display_id)
        .ok_or("capture.missing")?;
    // Exclude this process rather than including the game in its own screenshot.
    let applications = content.applications();
    let own_app = applications
        .iter()
        .find(|app| app.process_id() == std::process::id() as i32)
        .ok_or("capture.exclude")?;
    SCContentFilter::create()
        .with_display(&display)
        .with_excluding_applications(&[own_app], &[])
        .build()
        .map_err(|_| "capture.exclude".to_string())
}

pub fn capture(display_id: u32) -> Result<Vec<u8>, String> {
    let filter = capture_filter(display_id)?;
    let width = unsafe { CGDisplayPixelsWide(display_id) };
    let height = unsafe { CGDisplayPixelsHigh(display_id) };
    if width == 0 || height == 0 {
        return Err("capture.dimensions".into());
    }
    // Preserve native pixels on normal and Retina displays, while bounding the
    // memory needed for unusual display sizes and the in-memory RGBA payload.
    const MAX_DIMENSION: f64 = 8192.0;
    const MAX_PIXELS: f64 = 32.0 * 1024.0 * 1024.0;
    let scale = (MAX_DIMENSION / width.max(height) as f64)
        .min((MAX_PIXELS / (width as f64 * height as f64)).sqrt())
        .min(1.0);
    let width = ((width as f64 * scale).floor() as u32).max(1);
    let height = ((height as f64 * scale).floor() as u32).max(1);
    let config = SCStreamConfiguration::new()
        .with_width(width)
        .with_height(height)
        .with_shows_cursor(false);
    let image = SCScreenshotManager::capture_image(&filter, &config)
        .map_err(|_| "capture.failed".to_string())?;
    let pixels = image
        .rgba_data()
        .map_err(|_| "capture.process".to_string())?;
    let mut payload = Vec::with_capacity(8 + pixels.len());
    payload.extend_from_slice(&(image.width() as u32).to_le_bytes());
    payload.extend_from_slice(&(image.height() as u32).to_le_bytes());
    payload.extend_from_slice(&pixels);
    Ok(payload)
}
