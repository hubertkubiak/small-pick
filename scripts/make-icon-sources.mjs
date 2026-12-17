// Renders the source images that `npx capacitor-assets generate --android`
// turns into launcher icons and splash screens. Run: npm run icons
import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const ICON = 1024;
const SPLASH = 2732;
const emoji = await readFile(new URL('../public/pinch.svg', import.meta.url));

const gradient = (size) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#9333ea"/>
    </linearGradient></defs>
    <rect width="${size}" height="${size}" fill="url(#g)"/>
  </svg>`);

/** The emoji rendered crisply at `size` px (SVG viewBox is 128). */
const emojiPng = (size) =>
  sharp(emoji, { density: Math.ceil((72 * size) / 128) }).resize(size, size).png().toBuffer();

const canvas = (size, background) =>
  sharp({ create: { width: size, height: size, channels: 4, background } });

const out = new URL('../assets/', import.meta.url);
await mkdir(out, { recursive: true });
const write = (img, name) => img.png().toFile(new URL(name, out).pathname.replace(/^\/(\w:)/, '$1'));

// Adaptive icon layers. capacitor-assets insets both layers by 16.7%, so each
// image fills just the visible area; the launcher then masks it to a circle,
// squircle etc. 60% keeps the hand clear of the corners.
await write(canvas(ICON, '#00000000').composite([{ input: await emojiPng(Math.round(ICON * 0.6)) }]), 'icon-foreground.png');
await write(sharp(gradient(ICON)), 'icon-background.png');
// Legacy (pre-Android 8) square icon.
await write(sharp(gradient(ICON)).composite([{ input: await emojiPng(Math.round(ICON * 0.66)) }]), 'icon-only.png');
// Splash screens in the app's light and dark background colours.
const splashHand = await emojiPng(Math.round(SPLASH * 0.16));
await write(canvas(SPLASH, '#f6f7fb').composite([{ input: splashHand }]), 'splash.png');
await write(canvas(SPLASH, '#0f1020').composite([{ input: splashHand }]), 'splash-dark.png');

console.log('Icon sources written to assets/');
