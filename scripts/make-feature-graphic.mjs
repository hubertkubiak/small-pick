// Renders the Google Play feature graphic (1024x500, no transparency) to
// store/feature-graphic.png: the name and tagline on the left, the results
// screenshot in a phone frame on the right. Run: node scripts/make-feature-graphic.mjs
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const W = 1024;
const H = 500;
const store = (path) => new URL(`../store/${path}`, import.meta.url);

const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4f46e5"/><stop offset="1" stop-color="#9333ea"/>
  </linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/>
  <circle cx="900" cy="80" r="260" fill="#ffffff" opacity="0.06"/>
  <circle cx="120" cy="520" r="200" fill="#ffffff" opacity="0.05"/>
  <g font-family="Segoe UI, Roboto, Arial, sans-serif" fill="#ffffff">
    <text x="64" y="215" font-size="80" font-weight="800">SmallPick</text>
    <text x="66" y="280" font-size="31" font-weight="600" opacity="0.95">Shrink photos to the size you need</text>
    <text x="66" y="325" font-size="23" opacity="0.8">On your phone. Nothing is uploaded.</text>
  </g>
</svg>`);

// The phone: the top of the results screenshot with rounded corners and a bezel.
const screenW = 300;
const screenH = 440;
const shot = await sharp(await readFile(store('screenshots/3-results.png')))
  .resize(screenW)
  .extract({ left: 0, top: 0, width: screenW, height: screenH })
  .composite([{
    input: Buffer.from(`<svg width="${screenW}" height="${screenH}"><rect width="${screenW}" height="${screenH}" rx="22" fill="#fff"/></svg>`),
    blend: 'dest-in',
  }])
  .png()
  .toBuffer();

const bezel = 12;
const phone = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${screenW + 2 * bezel}" height="${screenH + bezel}">
  <rect width="${screenW + 2 * bezel}" height="${screenH + 2 * bezel}" rx="34" fill="#16182d"/>
</svg>`);

const emoji = await sharp(await readFile(new URL('../public/pinch.svg', import.meta.url)), { density: 150 })
  .resize(96, 96)
  .png()
  .toBuffer();

const phoneLeft = 650;
const phoneTop = 60; // the phone runs off the bottom edge

await sharp(background)
  .composite([
    { input: phone, left: phoneLeft, top: phoneTop },
    { input: shot, left: phoneLeft + bezel, top: phoneTop + bezel },
    { input: emoji, left: 64, top: 50 },
  ])
  .flatten({ background: '#4f46e5' })
  .removeAlpha()
  .png()
  .toFile(fileURLToPath(store('feature-graphic.png')));
