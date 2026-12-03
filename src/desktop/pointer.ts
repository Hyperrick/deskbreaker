type ClientPoint = { x: number; y: number };

/** Fall back to the last known screen coordinates when native lookup fails. */
function fallbackPointer(last: ClientPoint | undefined): ClientPoint {
  if (!last) return { x: innerWidth / 2, y: innerHeight / 2 };
  const border = Math.max(0, (outerWidth - innerWidth) / 2);
  return {
    x: last.x - screenX - border,
    y: last.y - screenY - (outerHeight - innerHeight - border),
  };
}

export class PointerTracker {
  private last?: ClientPoint;
  remember = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen')
      this.last = { x: event.screenX, y: event.screenY };
  };
  fallback() {
    return fallbackPointer(this.last);
  }
}

/** Query the real cursor after the window has moved into fullscreen. */
export async function fullscreenPointer(): Promise<ClientPoint | null> {
  if (!('__TAURI_INTERNALS__' in window)) return null;
  try {
    const { cursorPosition, getCurrentWindow, primaryMonitor } =
      await import('@tauri-apps/api/window');
    const win = getCurrentWindow();
    const [cursor, origin, scale, primary] = await Promise.all([
      cursorPosition(),
      win.innerPosition(),
      win.scaleFactor(),
      /Mac/.test(navigator.platform) ? primaryMonitor() : Promise.resolve(null),
    ]);
    if (
      !Number.isFinite(cursor.x) ||
      !Number.isFinite(cursor.y) ||
      !Number.isFinite(origin.x) ||
      !Number.isFinite(origin.y) ||
      !Number.isFinite(scale) ||
      scale <= 0
    )
      return null;
    // macOS reports global cursor pixels at the primary display's scale, while
    // the window position uses the scale of the display hosting the window.
    const cursorScale = primary?.scaleFactor || scale;
    return {
      x: cursor.x / cursorScale - origin.x / scale,
      y: cursor.y / cursorScale - origin.y / scale,
    };
  } catch {
    return null;
  }
}
