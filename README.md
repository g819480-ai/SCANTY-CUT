# SCANTY CUT

SCANTY CUT is an early browser-based video editor starter project. It is a separate project from SCANTY HOST.

## Included in this starter

- Next.js 15 + React + TypeScript
- Responsive dark editing workspace
- Local video import and preview
- Playback controls and a basic single-track timeline display
- Adjustable live preview controls:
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
