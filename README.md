# SCANTY CUT

SCANTY CUT is an early browser-based video editor starter project. It is a separate project from SCANTY HOST.

## Included in this starter

- Next.js 15 + React + TypeScript
- Responsive dark editing workspace
- Local video import and preview
- Playback and seek controls
- Basic video-track display
- Adjustable live preview effects:
  - Brightness, contrast, saturation
  - Blur, black & white, sepia
  - Vignette and film grain overlays
- Reset controls and non-destructive preview adjustments

## Not included yet

This is a foundation, not a finished CapCut replacement. Multi-track editing, clip trimming/splitting, transitions, keyframes, audio editing, project persistence and final MP4 rendering/export still need to be implemented. The Export button is intentionally marked as a future feature; it does not create a file yet.

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Build

```bash
npm run build
```

## Architecture direction

The first release should keep core editing local to the browser and avoid paid third-party video-editing APIs. A later rendering stage can use FFmpeg/FFmpeg.wasm or a self-hosted FFmpeg worker, depending on performance and export requirements. Browser preview effects in this starter use CSS filters and overlays; production export must apply equivalent effects in the rendering pipeline.

## Important

This starter does not upload media to a server. Imported video is held as a local browser object URL and is cleared when the page/session is refreshed or closed.

## Optional native iPhone Photos picker

SCANTY CUT remains a normal Next.js website on Render. An optional Capacitor iOS shell is included for installing the same website as an iPhone app with Apple’s native Photos picker.

```bash
npm install
npm run cap:add:ios       # once, on macOS with Xcode installed
npm run build:ios
npm run cap:open:ios
```

The native picker is implemented with `PHPickerViewController` in the local `@scanty/media-picker` package. **New video** opens an ordered multi-select video picker, and **Edit photo** opens an ordered multi-select image picker. The app does not open the camera and does not request unrestricted Photos permission. Selected files retain their native name and MIME type and are passed to the existing editor as file-backed objects rather than base64 payloads.

The current editor opens one source file per project, so multiple selected assets are imported in order as multiple local IndexedDB projects; the first selection opens immediately. Browser visitors continue to use the existing multiple-file `<input>` fallback and never see fake native-picker behavior.

Native verification still requires macOS, Xcode, an Apple signing team/profile, and a physical iPhone or iOS Simulator. The sandbox can validate the TypeScript bridge, Render production build, static Capacitor export, and native plugin registration metadata, but it cannot present PHPicker, sign, install, or run an iOS app.
