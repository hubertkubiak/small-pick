<div align="center">

<img src="public/pinch.svg" width="96" height="96" alt="" />

# SmallPick

**Shrink a photo to a target file size, losing as little quality as possible.**

Got a 15 MB photo and a form that only accepts 10 MB? Type `10` and download a file<br />
that fits the limit, at the highest quality that still fits.

[![Deploy](https://github.com/hubertkubiak/small-pick/actions/workflows/deploy.yml/badge.svg)](https://github.com/hubertkubiak/small-pick/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![No compression libraries](https://img.shields.io/badge/compression-no%20libraries-0f7b4f)

### [▶ Open the app](https://hubertkubiak.github.io/small-pick/)

<img src="docs/screenshot.jpg" width="720" alt="SmallPick: two photos compressed from 13.0 MB and 8.9 MB to 5 MB or less each" />

</div>

---

## Contents

- [Features](#features)
- [Privacy](#privacy)
- [How it works](#how-it-works)
- [Why it is built this way](#why-it-is-built-this-way)
- [Getting started](#getting-started)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Android app](#android-app)
- [Project structure](#project-structure)
- [Tests](#tests)
- [Limitations](#limitations)
- [Credits](#credits)
- [License](#license)

## Features

| | |
|---|---|
| 🎯 **Hard limit** | The result never exceeds the size you set. 1 MB = 1,000,000 bytes, so the file also fits where a megabyte is counted as 1,048,576 bytes. |
| 🔍 **Highest possible quality** | A binary search finds the highest JPEG quality (50–100) at which the file fits. Six attempts are enough. |
| 📐 **Dimensions untouched** | By default only the quality changes. Reducing dimensions is a separate option for when quality alone is not enough. |
| 🖼️ **Many photos at once** | Drag in or pick several files. They are processed one after another so memory does not run out. |
| ⚖️ **Before and after** | Preview, file size, dimensions and the quality used, e.g. `15.0 MB → 9.7 MB, quality 93`. |
| ✅ **No needless work** | A photo that already fits the limit is left unchanged and you download the original. |
| 🌐 **Two languages** | English (default) and Polish. On the website an EN / PL switch sits in the corner and the choice is remembered. The Android app has no switch: it follows the phone's language, Polish for Polish and English for anything else. Numbers and downloaded file names follow the language. |
| 📱 **Phone and desktop** | Works from 360 px wide, has a dark mode and full keyboard support. Phone photos do not come out rotated. |
| 📲 **Share to SmallPick** | On Android, select photos in the gallery and tap *Share → SmallPick*: they are compressed straight away with the current limit. |
| 📴 **Offline and installable** | After the first visit the website works without internet, and the browser can install it like an app (*Install app* or *Add to Home screen*). |
| 🤖 **Android app** | The same code runs as a native Android app built with Capacitor. **Save to gallery** puts the result in a *SmallPick* album; **Share** sends it straight to another app. |

Input: **JPEG, PNG, WebP**. Output: always **JPEG**.

## Privacy

> [!NOTE]
> Photos never leave your device. There is no backend, no accounts and no analytics.
> The browser does all the compression through the Canvas API. You can check this in the *Network* tab: no request ever carries a photo.

> [!WARNING]
> The compressed file does not contain EXIF data (such as the date taken and location). That is good for privacy, but keep the original if you need this data.

## How it works

```mermaid
flowchart TD
    A[Photo] --> B{Within<br/>the limit?}
    B -- yes --> S[✅ Original, unchanged]
    B -- no --> C[Decode with<br/>EXIF orientation]
    C --> D[Draw on a canvas<br/>over a white background]
    D --> E[Binary search<br/>for quality 50–100]
    E --> F{Did anything<br/>fit?}
    F -- yes --> G[✅ JPEG at the highest<br/>fitting quality]
    F -- no --> H{Reducing dimensions<br/>allowed?}
    H -- no --> X[⚠️ Does not fit:<br/>hint for the user]
    H -- yes --> I{Fewer than<br/>5 attempts?}
    I -- yes --> J[New scale] --> D
    I -- no --> X
```

1. **Skipping.** If the original already fits the limit, it is not re-encoded.
2. **Decoding.** `createImageBitmap(file, { imageOrientation: 'from-image' })` applies the EXIF orientation, so portrait phone photos stay upright.
3. **White background.** JPEG has no transparency, so the canvas is filled with white before the image is drawn. Otherwise transparent areas of a PNG would turn black.
4. **Quality search.** `findBestQuality` binary-searches for the highest whole-number quality between 50 and 100 at which `canvas.toBlob` produces a file no larger than the limit. The best fitting blob so far is kept, so the winner is never encoded twice.
5. **Scaling (optional).** When even quality 50 is too large, the image is scaled down:

   ```
   new scale = current scale × √(limit / size at quality 50) × 0.95
   ```

   File size grows roughly with the pixel count, hence the square root. The 0.95 factor is a safety margin. The aspect ratio is kept, with at most 5 attempts.

Every recalculation starts from the original, never from a previously compressed version. When the limit or an option changes, results are marked as outdated and the **Compress** button recalculates them.

> [!TIP]
> The result is sometimes noticeably smaller than the limit. That is expected: JPEG size jumps in steps between quality levels.

## Why it is built this way

**A size limit, not a quality slider.** Forms say "max 5 MB", not "quality 80". So you type the limit and the app works out the quality, instead of you guessing and trying again.

**Binary search for the quality.** A JPEG gets bigger as the quality goes up, so the highest quality that fits can be found by halving the range 50–100 each time: at most 7 encodes instead of up to 51 when trying every value. One encode of a 12-megapixel photo takes a noticeable fraction of a second, so this is the difference between about a second and many. The size is not perfectly monotonic, so the search keeps the best file that actually fitted: the result is always a file that was measured, never an estimate.

**A floor at quality 50, and resizing as an opt-in.** Below 50 JPEG artefacts become obvious. Rather than quietly hand back a blurry photo, the app says it does not fit and offers to reduce the dimensions, which the user switches on knowingly.

**No compression libraries.** Every browser already ships a JPEG encoder behind `canvas.toBlob`. A WebAssembly encoder such as MozJPEG can produce somewhat smaller files, but it means a large extra download and a build step. For "make it fit under the limit" the built-in encoder is good enough, and the app stays small.

**One photo at a time, always from the original.** A decoded 12-megapixel photo takes about 48 MB of memory, so processing twenty in parallel could crash a phone's browser. Every attempt starts from the original file, never from an earlier compressed version, so quality is lost once, not repeatedly.

**No backend.** Photos stay on the device, there is nothing to secure or pay for, and the site is static files on GitHub Pages.

**One codebase for the web and Android.** Capacitor wraps the same build in a native app. The differences live in two small files: [`platform.ts`](src/lib/platform.ts) (download vs saving to the gallery) and [`sharedFiles.ts`](src/lib/sharedFiles.ts) (photos shared to the app).

**Shared photos are not copied over the bridge.** The native plugin passes only `content://` addresses to the web app, which reads them through Capacitor's local server. Sending a 10 MB photo as base64 through the bridge would cost time and memory.

**A hand-written service worker.** The app is a single page with content-hashed files, so about forty lines cover offline use: a small Vite plugin fills in the file list and a version hash at build time. A library such as Workbox would add more than it saves here.

**Texts without an i18n library.** Both languages are typed objects, so TypeScript reports a missing translation at build time.

## Getting started

Requires [Node.js](https://nodejs.org/) LTS.

```bash
git clone https://github.com/hubertkubiak/small-pick.git
cd small-pick
npm install
npm run dev
```

The app starts at the address Vite prints, usually <http://localhost:5173>.

| Script | What it does |
|---|---|
| `npm run dev` | development server with hot reload |
| `npm test` | unit tests (Vitest) |
| `npm run test:watch` | tests in watch mode |
| `npm run test:e2e` | end-to-end tests (Playwright) against the production build |
| `npm run build` | type check and production build into `dist/` |
| `npm run preview` | preview the production build |

## Deploying to GitHub Pages

On every push to `main`, the [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) workflow installs dependencies, runs the unit and end-to-end tests, builds the app and publishes `dist/` to GitHub Pages.

One-time setup in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Vite uses a relative base path (`base: './'`), so the same build works at `https://<user>.github.io/small-pick/`, on a custom domain and on any other static host.

## Android app

The web app is wrapped in a native Android project with [Capacitor](https://capacitorjs.com/). The code is shared: the site on GitHub Pages and the app are built from the same `src/`. The only differences are in [`src/lib/platform.ts`](src/lib/platform.ts): in the app, **Download** becomes two buttons, because a WebView cannot download files. **Save to gallery** writes the photo to *Pictures/SmallPick* through a small native plugin, [`GalleryPlugin.java`](android/app/src/main/java/io/github/hubertkubiak/smallerisbetter/GalleryPlugin.java); Android 10+ needs no permission for that, and on Android 8–9 the button opens the share sheet instead. **Share** opens the Android share sheet.

**Share to SmallPick:** the app appears in Android's share sheet for images. A small native plugin, [`SharedFilesPlugin.java`](android/app/src/main/java/io/github/hubertkubiak/smallerisbetter/SharedFilesPlugin.java), receives the photos and passes them to the web app ([`sharedFiles.ts`](src/lib/sharedFiles.ts)), which compresses them at once. Photos shared while the app is closed are kept until it has started. The app has no language switch: it follows the phone's language.

**Requirements:** Node 24+, JDK 21 and Android Studio 2026.1.4 or newer (Capacitor 9). The app runs on Android 8.0 (API 26) and newer.

```bash
npm run build            # build the web app into dist/
npx cap sync android     # copy it into the Android project
npx cap open android     # open the project in Android Studio, then press Run
```

**Download:** the latest signed APK is on the [Releases](https://github.com/hubertkubiak/small-pick/releases/latest) page. Open it on a phone and allow installing from that source.

**Builds** run in GitHub Actions ([`android.yml`](.github/workflows/android.yml)):

- every push to `main` builds a debug APK, available in the run's *Artifacts*;
- a version tag builds an APK (to install directly) and an AAB (the format Google Play takes), both signed with the release key, and publishes them as a release:

  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```

  The tag sets the version shown on the phone (`1.0.0`). The signing key is never in the repository: the workflow reads it from the `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` repository secrets. To build them locally, point `SMALLPICK_SIGNING` at a properties file with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`, then run `./gradlew assembleRelease bundleRelease` in `android/`.

**App icon:** the launcher icon and splash screens are generated from [`public/pinch.svg`](public/pinch.svg). After changing the graphic, run `npm run icons`.

**Privacy policy** for Google Play: [`privacy.html`](https://hubertkubiak.github.io/small-pick/privacy.html) (source: [`public/privacy.html`](public/privacy.html)).

## Project structure

```
src/
├── App.tsx                 # screen, processing queue, aria-live announcements
├── photosReducer.ts        # app state (useReducer)
├── types.ts                # PhotoItem, Status, Issue, Settings
├── i18n/
│   ├── messages.ts         # EN and PL texts (typed, no library)
│   └── LanguageContext.tsx # language choice, number formatting
├── components/
│   ├── LanguageSwitch.tsx  # EN / PL switch
│   ├── DropZone.tsx        # drag and drop, file picker
│   ├── SettingsBar.tsx     # limit, resize option, “Compress” button
│   ├── PhotoList.tsx       # list and summary
│   └── PhotoCard.tsx       # before/after, result, download
└── lib/
    ├── findBestQuality.ts  # pure binary search for quality
    ├── compressImage.ts    # Canvas: decoding, drawing, scaling
    ├── platform.ts         # web vs Android: download, gallery or share sheet
    ├── sharedFiles.ts      # Android: photos shared to the app
    └── format.ts           # sizes, limit parsing, file names
pwa/sw.js                   # service worker template, filled in by the build
e2e/                        # Playwright end-to-end tests
android/                    # native Android project (Capacitor)
```

Stack: **Vite + React + TypeScript (strict)**, plain CSS, Vitest, Playwright. Compression uses only the browser's Canvas API, with no third-party libraries.

## Tests

```bash
npm test
```

`findBestQuality` is a pure function that takes an `encode` function, so the tests plug in a fake encoder and run without a browser. Among other things, the tests check that:

- the highest quality that fits is returned, and 100 when everything fits;
- when nothing fits, the result is `best: null` together with the size at quality 50;
- a file exactly equal to the limit is accepted;
- `encode` is called at most 7 times;
- a limit of `2,5` works the same as `2.5`, and `holiday.png` becomes `holiday-compressed.jpg` (`wakacje-zmniejszone.jpg` in Polish);
- sizes and photo counts are formatted for the language, including Polish plural forms;
- changing the limit or an option marks results as outdated, and the result of a removed photo is ignored.

End-to-end tests (Playwright) run against the production build in a real browser:

```bash
npx playwright install chromium   # once
npm run test:e2e
```

- a 3000 × 2000 photo is added with a 1 MB limit, compressed and downloaded; the downloaded file must be a JPEG of at most 1,000,000 bytes, and not needlessly small;
- after the first visit the browser goes offline and reloads, and the app still opens from the service worker's cache.

Both kinds of tests run in GitHub Actions before every deploy.

## Limitations

Out of scope for version 1:

- downloading everything as a ZIP,
- keeping EXIF data,
- HEIC support (iPhone photos in this format need to be exported as JPEG first),
- WebP or AVIF output,
- cropping, rotating and filters,
- processing in a Web Worker,
- *Share → SmallPick* from other apps on the website (the Web Share Target API); on Android use the app.

Very large images can exceed the browser's canvas size limit. The app then shows a message on that photo and carries on with the rest.

## Credits

The pinching hand graphic is [🤏 from Noto Emoji](https://github.com/googlefonts/noto-emoji/tree/main/2D/svg) by Google, licensed under the [Apache License 2.0](public/licenses/noto-emoji.txt).

## License

[MIT](LICENSE). The pinching hand graphic keeps its own Apache 2.0 license, see [Credits](#credits).
