import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

import { v2 as cloudinary } from 'cloudinary';

import { photoPublicId } from '../scripts/cloudinary/config.mjs';
import { photos, type PhotoId } from '../src/content/photos.ts';

import type { Plugin, ResolvedConfig } from 'vite';

const VIRTUAL_ID = 'virtual:lina-photos';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export type PhotoSize = 'page' | 'tiny' | 'small' | 'thumb' | 'large' | 'full' | 'view';
export type PhotoUrls = Partial<Record<PhotoId, Record<PhotoSize, string>>>;

/**
 * Signed Cloudinary URL of every photo in each allowed size, or `null` without
 * CLOUDINARY_URL. Signed here, at build time, with the API secret from the
 * environment: only the finished URLs reach the browser and the HTML, never the
 * secret and never an URL to the original. Each URL uses a named transformation
 * (tiny, small, thumb, large and full: the watermarked ladder, from 480 px to
 * the uploaded resolution; view: the enlarged photo; page: no watermark), so
 * editing it does not give access to anything else.
 *
 * Whether a photo carries the watermark is decided per photo in Sanity
 * (`watermark`): a photo without it only exists as `page`, so every size of it
 * points to that one version.
 */
const signWithKey = (cloudinaryUrl?: string): PhotoUrls | null => {
  if (!cloudinaryUrl) return null;

  const { hostname: cloud_name, username: api_key, password: api_secret } = new URL(cloudinaryUrl);
  const urls: PhotoUrls = {};

  for (const [id, info] of Object.entries(photos)) {
    const publicId = photoPublicId(info.file.replace(/\.[^.]+$/, ''));
    const url = (name: string) =>
      cloudinary.url(publicId, {
        cloud_name,
        api_key,
        api_secret: decodeURIComponent(api_secret),
        type: 'authenticated',
        sign_url: true,
        secure: true,
        transformation: [{ transformation: name }],
      });

    if (!info.watermark) {
      const page = url('lina_page');

      urls[id] = { page, tiny: page, small: page, thumb: page, large: page, full: page, view: page };

      continue;
    }

    const thumb = url('lina_thumb');

    // No unwatermarked URL is ever signed for a watermarked photo: `page` falls back to `thumb`.
    urls[id] = {
      page: thumb,
      tiny: url('lina_tiny'),
      small: url('lina_small'),
      thumb,
      large: url('lina_large'),
      full: url('lina_full'),
      view: url('lina_view'),
    };
  }

  return urls;
};

/**
 * The URLs the site serves: for each photo, the ones Revelado signed and saved
 * in Sanity when it published (`urls`, read by `pnpm content`), and otherwise
 * the ones signed here with CLOUDINARY_URL. Once every photo has its `urls`,
 * the build no longer needs CLOUDINARY_URL. `null` when there are none at all:
 * the site then uses the local files in public/photos.
 */
export const signPhotoUrls = (cloudinaryUrl?: string): PhotoUrls | null => {
  const signed = signWithKey(cloudinaryUrl);
  const urls: PhotoUrls = {};

  for (const [id, info] of Object.entries(photos)) {
    const url = info.urls ?? signed?.[id];

    if (url) urls[id] = url;
  }

  return Object.keys(urls).length ? urls : null;
};

/** Whether every photo can be served from Cloudinary, so the originals in public/photos must not be published. */
const servedFromCloudinary = (cloudinaryUrl?: string) =>
  Boolean(cloudinaryUrl) || Object.values(photos).every(info => info.urls);

/**
 * Exposes `virtual:lina-photos` with the signed URLs (see `signPhotoUrls`), or
 * `null` when CLOUDINARY_URL is not set: the site then uses the local files in
 * public/photos.
 */
export const photosPlugin = (cloudinaryUrl?: string): Plugin => {
  let config: ResolvedConfig;

  return {
    name: 'lina-photos',
    configResolved(resolved) {
      config = resolved;
    },
    /*
     * With Cloudinary the originals in public/photos must not be published:
     * remove the copy Vite makes in the build output.
     */
    async closeBundle() {
      if (servedFromCloudinary(cloudinaryUrl) && config.command === 'build') {
        await rm(resolve(config.root, config.build.outDir, 'photos'), { recursive: true, force: true });
      }
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;

      return `export const photoUrls = ${JSON.stringify(signPhotoUrls(cloudinaryUrl))};`;
    },
  };
};
