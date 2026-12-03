const MAX_DIMENSION = 8192;
const MAX_PIXELS = 32 * 1024 * 1024;

export interface DisplayInfo {
  id: number;
  width: number;
  height: number;
}
export function captureAvailable() {
  return '__TAURI_INTERNALS__' in window;
}

export function isCapturePermissionError(error: unknown): boolean {
  return (
    error === 'capture.permission' ||
    (error instanceof Error && error.message === 'capture.permission')
  );
}

/** Check macOS permission without triggering the system permission prompt. */
export async function hasScreenCaptureAccess(): Promise<boolean> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<boolean>('has_screen_capture_access');
}

export async function listDisplays(): Promise<DisplayInfo[]> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<DisplayInfo[]>('list_capture_displays');
}

/** Opens only the system's screen-recording settings; never changes permission. */
export async function openScreenSettings(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('open_screen_capture_settings');
}

/** Restart from the app bundle after the user changes screen permission. */
export async function restartForScreenAccess(): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('restart_for_screen_access');
}

/** Continue the wizard only when the preceding instance requested a restart. */
export async function shouldResumeScreenSetup(): Promise<boolean> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('should_resume_screen_setup');
}

/** Decode the native in-memory RGBA payload without changing its aspect ratio. */
export async function captureDisplay(
  displayId: number,
): Promise<HTMLCanvasElement> {
  const { invoke } = await import('@tauri-apps/api/core');
  const data = await invoke<ArrayBuffer>('capture_display', { displayId });
  if (!(data instanceof ArrayBuffer) || data.byteLength < 8) {
    throw new Error('capture.invalidFormat');
  }
  const header = new DataView(data);
  const width = header.getUint32(0, true),
    height = header.getUint32(4, true);
  if (
    !width ||
    !height ||
    width > MAX_DIMENSION ||
    height > MAX_DIMENSION ||
    width * height > MAX_PIXELS ||
    data.byteLength !== 8 + width * height * 4
  ) {
    throw new Error('capture.invalidFormat');
  }
  const capture = document.createElement('canvas');
  capture.width = width;
  capture.height = height;
  const source = capture.getContext('2d');
  if (!source) throw new Error('capture.canvas');
  source.putImageData(
    new ImageData(new Uint8ClampedArray(data, 8), width, height),
    0,
    0,
  );
  return capture;
}

/** Fit the snapshot after the fullscreen game's dimensions are known. */
export function fitDesktop(
  capture: HTMLCanvasElement,
  viewportWidth: number,
  viewportHeight: number,
): HTMLCanvasElement {
  const { width, height } = capture;
  const aspect =
    viewportWidth > 0 && viewportHeight > 0
      ? viewportWidth / viewportHeight
      : width / height;
  if (Math.abs(width / height - aspect) < 0.00001) return capture;
  // Match the viewport aspect without throwing away source pixels. The bounds
  // also apply to the padded image when another display has a different shape.
  let targetWidth = Math.max(width, height * aspect);
  let targetHeight = targetWidth / aspect;
  const limit = Math.min(
    1,
    MAX_DIMENSION / Math.max(targetWidth, targetHeight),
    Math.sqrt(MAX_PIXELS / (targetWidth * targetHeight)),
  );
  targetWidth = Math.max(1, Math.floor(targetWidth * limit));
  targetHeight = Math.max(1, Math.floor(targetHeight * limit));
  if (targetWidth === width && targetHeight === height) return capture;
  const desktop = document.createElement('canvas');
  desktop.width = targetWidth;
  desktop.height = targetHeight;
  const target = desktop.getContext('2d');
  if (!target) throw new Error('capture.canvas');
  target.fillStyle = '#142824';
  target.fillRect(0, 0, targetWidth, targetHeight);
  const scale = Math.min(targetWidth / width, targetHeight / height);
  const w = width * scale,
    h = height * scale;
  target.drawImage(
    capture,
    (targetWidth - w) / 2,
    (targetHeight - h) / 2,
    w,
    h,
  );
  // Release the larger transient canvas as soon as the fitted copy exists.
  capture.width = 1;
  capture.height = 1;
  return desktop;
}

export async function prepareDisplayCapture(displayId: number): Promise<void> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke('prepare_display_capture', { displayId });
}
