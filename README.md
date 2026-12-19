<div align="center">

<img src="public/pinch.svg" width="96" height="96" alt="" />

# SmallPick

**Shrink a photo to a target file size, losing as little quality as possible.**

Got a 15 MB photo and a form that only accepts 10 MB? Type `10` and download a file<br />
that fits the limit, at the highest quality that still fits.

[![Deploy](https://github.com/hubertkubiak/smallerisbetter/actions/workflows/deploy.yml/badge.svg)](https://github.com/hubertkubiak/smallerisbetter/actions/workflows/deploy.yml)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![No compression libraries](https://img.shields.io/badge/compression-no%20libraries-0f7b4f)

### [▶ Open the app](https://hubertkubiak.github.io/smallerisbetter/)

<img src="docs/screenshot.jpg" width="720" alt="SmallPick: two photos compressed from 13.0 MB and 8.9 MB to 5 MB or less each" />

</div>

---

## Contents

- [Features](#features)
- [Privacy](#privacy)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Android app](#android-app)
- [Project structure](#project-structure)
- [Tests](#tests)
- [Limitations](#limitations)
- [Credits](#credits)

## Features

| | |
|---|---|
| 🎯 **Hard limit** | The result never exceeds the size you set. 1 MB = 1,000,000 bytes, so the file also fits where a megabyte is counted as 1,048,576 bytes. |
| 🔍 **Highest possible quality** | A binary search finds the highest JPEG quality (50–100) at which the file fits. Six attempts are enough. |
| 📐 **Dimensions untouched** | By default only the quality changes. Reducing dimensions is a separate option for when quality alone is not enough. |
| 🖼️ **Many photos at once** | Drag in or pick several files. They are processed one after another so memory does not run out. |
| ⚖️ **Before and after** | Preview, file size, dimensions and the quality used, e.g. `15.0 MB → 9.7 MB, quality 93`. |
| ✅ **No needless work** | A photo that already fits the limit is left unchanged and you download the original. |
| 🌐 **Two languages** | English (default) and Polish. The Android app starts in the phone's language: Polish for Polish, English for anything else. An EN / PL switch sits in the corner and a choice made there is remembered. Numbers and downloaded file names follow the language. |
| 📱 **Phone and desktop** | Works from 360 px wide, has a dark mode and full keyboard support. Phone photos do not come out rotated. |
| 🤖 **Android app** | The same code runs as a native Android app built with Capacitor. Results go to the system share sheet: save to Files or Photos, or send straight to another app. |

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

## Getting started

Requires [Node.js](https://nodejs.org/) LTS.

```bash
git clone https://github.com/hubertkubiak/smallerisbetter.git
cd smallerisbetter
npm install
npm run dev
```

The app starts at the address Vite prints, usually <http://localhost:5173>.

| Script | What it does |
|---|---|
| `npm run dev` | development server with hot reload |
| `npm test` | unit tests (Vitest) |
| `npm run test:watch` | tests in watch mode |
| `npm run build` | type check and production build into `dist/` |
| `npm run preview` | preview the production build |

## Deploying to GitHub Pages

On every push to `main`, the [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) workflow installs dependencies, runs the tests, builds the app and publishes `dist/` to GitHub Pages.

One-time setup in the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

Vite uses a relative base path (`base: './'`), so the same build works at `https://<user>.github.io/smallerisbetter/`, on a custom domain and on any other static host.

## Android app

The web app is wrapped in a native Android project with [Capacitor](https://capacitorjs.com/). The code is shared: the site on GitHub Pages and the app are built from the same `src/`. The only differences are in [`src/lib/platform.ts`](src/lib/platform.ts): in the app, **Download** becomes **Save or share** and opens the Android share sheet, because a WebView cannot download files.

**Requirements:** Node 24+, JDK 21 and Android Studio 2026.1.4 or newer (Capacitor 9). The app runs on Android 8.0 (API 26) and newer.

```bash
npm run build            # build the web app into dist/
npx cap sync android     # copy it into the Android project
npx cap open android     # open the project in Android Studio, then press Run
```

**Download:** the latest signed APK is on the [Releases](https://github.com/hubertkubiak/small-pick/releases/latest) page. Open it on a phone and allow installing from that source.

**Builds** run in GitHub Actions ([`android.yml`](.github/workflows/android.yml)):

- every push to `main` builds a debug APK, available in the run's *Artifacts*;
- a version tag builds an APK signed with the release key and publishes it as a release:

  ```bash
  git tag v1.0.0
  git push origin v1.0.0
  ```

  The tag sets the version shown on the phone (`1.0.0`). The signing key is never in the repository: the workflow reads it from the `KEYSTORE_BASE64` and `KEYSTORE_PASSWORD` repository secrets. To build a signed APK locally, point `SMALLPICK_SIGNING` at a properties file with `storeFile`, `storePassword`, `keyAlias` and `keyPassword`, then run `./gradlew assembleRelease` in `android/`.

**App icon:** the launcher icon and splash screens are generated from [`public/pinch.svg`](public/pinch.svg). After changing the graphic, run `npm run icons`.

**Privacy policy** for Google Play: [`privacy.html`](https://hubertkubiak.github.io/smallerisbetter/privacy.html) (source: [`public/privacy.html`](public/privacy.html)).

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
    ├── platform.ts         # web vs Android: download or share sheet
    └── format.ts           # sizes, limit parsing, file names
```

Stack: **Vite + React + TypeScript (strict)**, plain CSS, Vitest. Compression uses only the browser's Canvas API, with no third-party libraries.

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

## Limitations

Out of scope for version 1:

- downloading everything as a ZIP,
- keeping EXIF data,
- HEIC support (iPhone photos in this format need to be exported as JPEG first),
- WebP or AVIF output,
- cropping, rotating and filters,
- processing in a Web Worker.

Very large images can exceed the browser's canvas size limit. The app then shows a message on that photo and carries on with the rest.

## Credits

The pinching hand graphic is [🤏 from Noto Emoji](https://github.com/googlefonts/noto-emoji/tree/main/2D/svg) by Google, licensed under the [Apache License 2.0](public/licenses/noto-emoji.txt).
