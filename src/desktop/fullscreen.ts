/** Keep the game in the current macOS Space so capture can see the desktop. */
export async function enterGameFullscreen(isMac: boolean): Promise<void> {
  if ('__TAURI_INTERNALS__' in window) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    if (isMac) {
      if (await win.isFullscreen()) await win.setFullscreen(false);
      await win.setSimpleFullscreen(true);
    } else await win.setFullscreen(true);
  } else {
    await document.documentElement.requestFullscreen();
  }
}

export async function exitGameFullscreen(isMac: boolean): Promise<void> {
  if ('__TAURI_INTERNALS__' in window) {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    if (isMac && !(await win.isFullscreen())) await win.setSimpleFullscreen(false);
    else await win.setFullscreen(false);
  } else if (document.fullscreenElement) {
    await document.exitFullscreen();
  }
}
