# Contributing to Deskbreaker

Anyone can fork Deskbreaker and submit a pull request. The project maintainer, Patrick Fürderer-Tosolini (@Hyperrick), reviews contributions and decides what to merge. For larger changes, open an
issue first so we can agree on the scope. Windows and Linux ports are especially
welcome. Start with the [Windows tracking issue](https://github.com/Hyperrick/deskbreaker/issues/2)
or the [Linux tracking issue](https://github.com/Hyperrick/deskbreaker/issues/1).

## Run locally

Install Node.js 22+, npm and Rust. On macOS, install the Xcode command line
tools. Run:

```sh
npm ci
npm run check
npm run dev
```

The browser preview is useful for UI work. Use the native app to test screen
capture. See the [README](README.md) for the signed macOS development build.

## Open a pull request

Fork the repo, make a branch and keep the change focused. Describe what changed,
how you tested it, and which OS, architecture and display setup you used.
For capture changes, test the permission flow, cancellation, capture at GO,
and returning to the menu. Use mock documents and accounts in screenshots.
Do not attach recordings that show private desktop content.

Keep platform-specific capture code under `src-tauri/src/capture`. Keep English
UI strings in `src/i18n/locales/en.ts`. If you add an asset, include its source
and the terms that allow redistribution. Release signing credentials stay with
the maintainer.
