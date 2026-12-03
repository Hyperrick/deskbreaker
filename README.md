# Deskbreaker

A small desktop stress-relief game for macOS 14 and later. Smash, saw, paint or
stamp a still image of your desktop, then wash it clean. Deskbreaker checks screen recording access before the countdown. It captures
the playable screenshot at GO and keeps it in memory on your device.

## Run locally

Install Node.js 22+, npm, Rust and the Xcode command line tools, then run:

```sh
npm ci
npm run check
npm run build:macos:dev
open src-tauri/target/debug/bundle/macos/Deskbreaker.app
```

The native development build uses an installed Apple Development signing
identity. If needed, set `DESKBREAKER_SIGNING_IDENTITY` to the certificate hash
before building. A consistent identity helps macOS recognize screen recording
permission across builds.

Run `npm run dev` for the browser UI preview or `npm run build` for a production
frontend build. Desktop capture requires the native macOS app.

## Play

Choose **LET’S BREAK STUFF** and grant screen recording permission if prompted.
Select a display if more than one is connected. The game enters fullscreen and
captures the desktop at **GO**.

Right-click to open the tool wheel, or hold right-click, drag to a tool and
release. Use keys **1–9** for Hammer, Wash, Machine Gun, Chainsaw, Flamethrower,
Paint, Phaser, Stamp and Termites. Scroll to change paint color. Open Settings
from the start screen or wheel, or press **S** while playing. **Esc** dismisses an
open overlay or returns to the start screen.

## Project layout

- `src/ui` and `src/i18n` contain the Svelte interface and English copy.
- `src/engine`, `src/damage`, `src/effects` and `src/tools` implement gameplay.
- `src/audio` handles playback. [The import manifest](assets/audio/imports.json)
  records the source and edits for the bundled recordings.
- `src-tauri` contains the native shell and macOS ScreenCaptureKit bridge.

See [GitHub Releases](https://github.com/Hyperrick/deskbreaker/releases) for downloads and release notes.

See [Contributing](CONTRIBUTING.md) to report bugs or propose a change.

The code is available under the [MIT License](LICENSE). See the
[asset terms](assets/README.md) for bundled audio, artwork and icons.
