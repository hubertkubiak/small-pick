// Renders the web app icons (PWA manifest, iOS home screen) and the Google Play
// icon from public/pinch.svg, in the same style as the Android launcher icon.
// Run: npm run icons
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const emoji = await readFile(new URL('../public/pinch.svg', import.meta.url));
const outDir = fileURLToPath(new URL('../public/icons/', import.meta.url));
const storeDir = fileURLToPath(new URL('../store/', import.meta.url));
await mkdir(outDir, { recursive: true });
await mkdir(storeDir, { recursive: true });

const gradient = (size, radius) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#9333ea"/>
    </linearGradient></defs>
    <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/>
  </svg>`);

const emojiPng = (size) =>
  sharp(emoji, { density: Math.ceil((72 * size) / 128) }).resize(size, size).png().toBuffer();

/**
 * `emojiShare`: how much of the icon the hand fills. Maskable icons keep it
 * inside the central safe zone, because launchers crop them to a circle.
 */
async function icon(size, name, { radius, emojiShare, dir = outDir }) {
  await sharp(gradient(size, radius))
    .composite([{ input: await emojiPng(Math.round(size * emojiShare)), gravity: 'center' }])
    .png()
    .toFile(`${dir}${name}`);
}

await icon(192, 'icon-192.png', { radius: 42, emojiShare: 0.62 });
await icon(512, 'icon-512.png', { radius: 112, emojiShare: 0.62 });
await icon(512, 'maskable-512.png', { radius: 0, emojiShare: 0.5 });
await icon(180, 'apple-touch-icon.png', { radius: 0, emojiShare: 0.62 });

// Google Play: a full square, because the store rounds the corners itself.
await icon(512, 'play-icon-512.png', { radius: 0, emojiShare: 0.62, dir: storeDir });
