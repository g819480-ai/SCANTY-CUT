# SCANTY CUT native iOS picker

The native implementation lives in the local `@scanty/media-picker` Capacitor package at [`../scanty-media-picker`](../scanty-media-picker). The package is linked from the root `package.json`; `npx cap sync ios` discovers its podspec and adds it to the Xcode target.

## Setup on macOS

1. Install Node 22+ and Xcode 16+ (the generated project currently targets iOS 15.0).
2. Install dependencies with `npm install`.
3. Run `npm run cap:add:ios` once. This creates the `ios/` Xcode project and runs the local picker installer.
4. Run `npm run build:ios` to create the static `out/` website bundle and sync Capacitor plugins.
5. Open the native project with `npm run cap:open:ios`, choose a signing team and bundle identifier in Xcode, then run on a physical iPhone or an iOS Simulator.

The app uses `PHPickerViewController` through the custom Capacitor plugin. It requests only user-selected assets through the system picker; it does not request unrestricted Photos library access and never opens the camera. The plugin writes selected items to the app temporary directory and returns file URLs, names, MIME types, and sizes. The web bridge converts those file URLs to browser `File` objects without a base64 round trip.

The hosted Render website is unchanged. A normal browser continues using the existing file input fallback. The native shell uses a conditional Next static export (`CAPACITOR_BUILD=1`) so the app can ship the same website locally instead of depending on Capacitor's development-only remote `server.url` configuration.

## Scope of multi-selection

The current SCANTY CUT editor opens one source media file per project. Native/browser multi-selection is therefore imported in selection order as multiple local SCANTY CUT projects, with the first selected item opened immediately in the existing editor. IndexedDB schema and editor/timeline behavior are unchanged.

## What cannot be verified in this Linux sandbox

Native picker presentation, iOS permission behavior, Xcode compilation, code signing, large-video transfer on a device, and App Store installation require macOS with Xcode, an Apple development team/signing profile, and an iPhone or iOS Simulator. The repository checks below only validate the web bridge types and the conditional website builds.
