type Point = { x: number; y: number };

/** Recover hover movement when the native webview omits DOM mouse events. */
export class PointerFollow {
  private stopped = false;
  private lastDOMMove = performance.now();
  private timer?: ReturnType<typeof setTimeout>;
  private abort = new AbortController();

  constructor(private update: (point: Point, pointerId?: number) => void) {
    const signal = this.abort.signal;
    const moved = (event: MouseEvent) => {
      if (event instanceof PointerEvent && !event.isPrimary) return;
      this.lastDOMMove = performance.now();
      update(
        { x: event.clientX, y: event.clientY },
        event instanceof PointerEvent ? event.pointerId : undefined,
      );
    };
    // mousemove also covers WKWebView versions that omit pointermove on hover.
    window.addEventListener('mousemove', moved, { signal, capture: true });
    window.addEventListener('pointermove', moved, { signal, capture: true });
    if ('__TAURI_INTERNALS__' in window) void this.followNative();
  }

  private async followNative() {
    try {
      const { cursorPosition, getCurrentWindow, primaryMonitor } =
        await import('@tauri-apps/api/window');
      const win = getCurrentWindow();
      let frame = '';
      let origin: Point = { x: 0, y: 0 };
      let scale = 1;
      let cursorScale = 1;
      const poll = async () => {
        if (this.stopped) return;
        try {
          if (
            !document.hidden &&
            document.hasFocus() &&
            performance.now() - this.lastDOMMove > 100
          ) {
            const nextFrame = [
              screenX,
              screenY,
              outerWidth,
              outerHeight,
              devicePixelRatio,
            ].join(',');
            if (nextFrame !== frame) {
              const [position, factor, primary] = await Promise.all([
                win.innerPosition(),
                win.scaleFactor(),
                /Mac/.test(navigator.platform)
                  ? primaryMonitor()
                  : Promise.resolve(null),
              ]);
              origin = position;
              scale = factor;
              cursorScale = primary?.scaleFactor || factor;
              frame = nextFrame;
            }
            const cursor = await cursorPosition();
            if (
              !this.stopped &&
              document.hasFocus() &&
              performance.now() - this.lastDOMMove > 100 &&
              scale > 0 &&
              cursorScale > 0
            ) {
              const point = {
                x: cursor.x / cursorScale - origin.x / scale,
                y: cursor.y / cursorScale - origin.y / scale,
              };
              if (Number.isFinite(point.x) && Number.isFinite(point.y))
                this.update(point);
            }
          }
        } catch {
          // DOM input continues to work if native cursor lookup is unavailable.
        } finally {
          if (!this.stopped) this.timer = setTimeout(poll, 32);
        }
      };
      if (!this.stopped) void poll();
    } catch {
      // Browser previews only need the DOM listeners.
    }
  }

  dispose() {
    this.stopped = true;
    this.abort.abort();
    clearTimeout(this.timer);
  }
}
