# Google Play assets

| File | Size | Made by |
|---|---|---|
| `play-icon-512.png` | 512 × 512, full square (Play rounds the corners) | `npm run icons` |
| `feature-graphic.png` | 1024 × 500, no transparency | `node scripts/make-feature-graphic.mjs` |
| `screenshots/1-start.png` | 1080 × 1920 | emulator |
| `screenshots/2-share-to-smallpick.png` | 1080 × 1920 | emulator |
| `screenshots/3-results.png` | 1080 × 1920 | emulator |

The screenshots come from the Android emulator (1080 × 2400), cropped to 9:16,
because Play rejects screenshots whose long side is more than twice the short
one. The photos in them are synthetic illustrations, not real photos.

The feature graphic uses `screenshots/3-results.png`, so render it again after
replacing that screenshot.
