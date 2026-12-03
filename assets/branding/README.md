# Deskbreaker app icon

`deskbreaker-icon.png` is the original image generated with the built-in Imagegen tool.

Regenerate the platform icon files with:

```sh
npm run tauri -- icon assets/branding/deskbreaker-icon.png --output src-tauri/icons
sips -z 32 32 assets/branding/deskbreaker-icon.png --out public/favicon.png
sips -z 180 180 assets/branding/deskbreaker-icon.png --out public/apple-touch-icon.png
```

The native bundle consumes the paths in `src-tauri/tauri.conf.json`; the web page consumes the PNG favicon and touch icon in `public/`.
