import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

const LIMIT_BYTES = 1_000_000; // the app counts 1 MB as 1,000,000 bytes

/** A 3000 × 2000 photo: colour gradients with grain, a few MB as a high-quality JPEG. */
async function grainyPhoto(): Promise<Buffer> {
  const width = 3000;
  const height = 2000;
  const pixels = Buffer.alloc(width * height * 3);
  let seed = 42;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const base = [60 + (120 * x) / width, 90 + (100 * y) / height, 180 - (80 * x) / width];
      for (let c = 0; c < 3; c++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        pixels[(y * width + x) * 3 + c] = Math.round(base[c]! + (seed % 41) - 20);
      }
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } }).jpeg({ quality: 98 }).toBuffer();
}

test('compresses a photo so the download fits the limit', async ({ page }) => {
  const photo = await grainyPhoto();
  expect(photo.length).toBeGreaterThan(LIMIT_BYTES * 2);

  await page.goto('./');
  await page.getByLabel('Maximum file size').fill('1');
  await page.locator('input[type=file]').setInputFiles({ name: 'holiday.jpg', mimeType: 'image/jpeg', buffer: photo });
  await page.getByRole('button', { name: 'Compress' }).click();
  await expect(page.getByText('Compressed', { exact: true })).toBeVisible({ timeout: 45_000 });

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('link', { name: /^Download/ }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe('holiday-compressed.jpg');
  const result = await readFile(await download.path());
  expect(result.length).toBeLessThanOrEqual(LIMIT_BYTES);
  expect(result.length).toBeGreaterThan(LIMIT_BYTES / 2); // high quality, not just tiny
  expect(result.subarray(0, 3)).toEqual(Buffer.from([0xff, 0xd8, 0xff])); // a JPEG
});

test('opens offline after the first visit', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(() => navigator.serviceWorker.ready);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'SmallPick' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Choose photos/ })).toBeVisible();
});
