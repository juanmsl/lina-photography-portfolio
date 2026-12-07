/* eslint-disable no-console -- CLI script: progress goes to the terminal. */
/**
 * One-time (and repeatable) Cloudinary setup for Lina's photos.
 *
 *   pnpm cloudinary:setup            new photos only; existing ones are kept
 *   pnpm cloudinary:setup --force    re-upload every photo and the watermark
 *
 * Reads CLOUDINARY_URL (cloudinary://<api_key>:<api_secret>@<cloud_name>) from
 * .env.local. It never prints the secret. It:
 *   1. Builds the watermark tile (scripts/cloudinary/watermark.svg) from the
 *      WATERMARK settings in scripts/cloudinary/watermark.mjs and uploads it
 *      as lina/watermark, if it is missing (or with --force).
 *   2. Creates or updates the named transformations (scripts/cloudinary/config.mjs),
 *      allowed under "Strict transformations".
 *   3. Uploads every new photo in public/photos/ as an *authenticated* asset
 *      (lina/photos/<name>): the original has no public URL; only signed URLs
 *      with one of the named transformations can be delivered.
 *   4. Generates the versions of every photo now (eager), so visitors never
 *      wait for Cloudinary to create one on their first request: the
 *      watermarked ladder and the enlarged view, or only lina_page for the
 *      photos marked without watermark in Sanity (read from the content that
 *      `pnpm content` downloads; files that are not in it get the watermark).
 *
 * Use --force after changing a photo file, the watermark or a transformation:
 * it replaces the photos, purges their cached versions and generates them again.
 */
import { readFile, readdir } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';

import { v2 as cloudinary } from 'cloudinary';

import { TRANSFORMATIONS, WATERMARK_ID, photoPublicId } from './cloudinary/config.mjs';
import { buildWatermarkTile } from './cloudinary/watermark.mjs';

if (!process.env.CLOUDINARY_URL) {
  console.error('Missing CLOUDINARY_URL. Add it to .env.local (see README → Photos on Cloudinary).');
  process.exit(1);
}

cloudinary.config({ secure: true });
const { cloud_name: cloudName } = cloudinary.config();

console.log(`Cloudinary cloud: ${cloudName}`);

const force = process.argv.includes('--force');

/** Whether an asset already exists in Cloudinary. */
const exists = async (publicId, type) => {
  try {
    await cloudinary.api.resource(publicId, { type });

    return true;
  } catch (error) {
    if (error?.error?.http_code === 404) return false;

    throw error;
  }
};

if (force || !(await exists(WATERMARK_ID, 'upload'))) {
  const tile = await buildWatermarkTile();

  console.log(`✓ Watermark tile built: ${tile.width} × ${tile.height} px`);
  await cloudinary.uploader.upload(tile.file, {
    public_id: WATERMARK_ID,
    asset_folder: 'lina',
    type: 'upload',
    overwrite: true,
    invalidate: true,
  });
  console.log(`✓ Watermark uploaded as ${WATERMARK_ID}`);
} else {
  console.log(`· Watermark ${WATERMARK_ID} already uploaded`);
}

for (const [name, transformation] of Object.entries(TRANSFORMATIONS)) {
  try {
    await cloudinary.api.create_transformation(name, transformation, { allowed_for_strict: true });
    console.log(`✓ Named transformation ${name} created`);
  } catch (error) {
    if (error?.error?.http_code !== 409) throw error;

    await cloudinary.api.update_transformation(name, { unsafe_update: transformation, allowed_for_strict: true });
    console.log(`✓ Named transformation ${name} updated`);
  }
}

const dir = 'public/photos';
const files = (await readdir(dir)).filter(f => /\.(jpe?g|png|webp|avif)$/i.test(f));

/** Photos without watermark (by file name), from the content downloaded from Sanity. */
const withoutWatermark = await readFile(new URL('../src/content/generated/content.json', import.meta.url), 'utf8')
  .then(text => Object.values(JSON.parse(text).photos))
  .then(photos => new Set(photos.filter(p => p.watermark === false).map(p => p.file)))
  .catch(() => {
    console.error('Missing src/content/generated/content.json: run `pnpm content` first.');
    process.exit(1);
  });

/** The named versions a photo needs, generated right away instead of on the first visit. */
const eagerFor = file =>
  Object.keys(TRANSFORMATIONS)
    .filter(name => (withoutWatermark.has(file) ? name === 'lina_page' : name !== 'lina_page'))
    .map(name => ({ transformation: name }));

for (const file of files) {
  const publicId = photoPublicId(basename(file, extname(file)));
  const eager = eagerFor(file);

  if (!force && (await exists(publicId, 'authenticated'))) {
    await cloudinary.uploader.explicit(publicId, { type: 'authenticated', eager });
    console.log(`· ${file}: already uploaded, versions generated`);

    continue;
  }

  await cloudinary.uploader.upload(join(dir, file), {
    public_id: publicId,
    asset_folder: 'lina/photos',
    type: 'authenticated',
    overwrite: true,
    invalidate: true,
    eager,
  });
  console.log(`✓ ${file} → ${publicId} (authenticated, versions generated)`);
}

console.log(`\nDone: ${files.length} photos. Remember to turn on Settings → Security → Strict transformations.`);
