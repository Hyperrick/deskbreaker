# Localization

English is the only active locale for now. Game-facing text lives in
`locales/en.ts`, including desktop illustration text, status messages, accessible
labels, and screen-capture errors. `t()` substitutes named plain-text placeholders
such as `{percent}`; translated strings must preserve their placeholders.

To add a language, create a catalogue with the same keys and type it as
`LocaleCatalogue` from `index.ts`. Register the catalogue in `index.ts` and add locale selection when a language
selector is needed; update `document.documentElement.lang`.
UI and the procedural desktop will both need a redraw when the active language
changes during a session. Strings in the macOS permission dialog are supplied by
`src-tauri/Info.plist`; localize those separately with `InfoPlist.strings` files.

Canvas labels use a maximum width to reduce overflow, but each new translation
still needs visual checks at desktop and narrow widths. Do not insert markup into
translations. Number/plural formats should use `Intl` when they become necessary.
