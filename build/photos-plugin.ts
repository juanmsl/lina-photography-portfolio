import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';

import { photos, type PhotoId } from '../src/content/photos.ts';

import type { Plugin, ResolvedConfig } from 'vite';

const VIRTUAL_ID = 'virtual:lina-photos';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

export type PhotoSize = 'page' | 'tiny' | 'small' | 'thumb' | 'large' | 'full' | 'view';
export type PhotoUrls = Partial<Record<PhotoId, Record<PhotoSize, string>>>;

/**
 * The signed Cloudinary URLs of every photo, as Revelado (the desktop app)
 * saved them in Sanity when it published (`urls`, read by `pnpm content`).
 * Each one uses a named transformation (tiny, small, thumb, large and full:
 * the watermarked ladder; view: the enlarged photo; page: no watermark), so
 * editing it does not give access to anything else. The site no longer signs
 * anything and never sees the Cloudinary secret. `null` when no photo has them
 * (for example `pnpm dev` with the seed content): the site then uses the local
 * files in public/photos.
 */
export const photoUrls = (): PhotoUrls | null => {
  const urls: PhotoUrls = {};

  for (const [id, info] of Object.entries(photos)) if (info.urls) urls[id] = info.urls;

  return Object.keys(urls).length ? urls : null;
};

/** Files of the photos that Revelado has not published yet (no `urls`). */
const unpublished = () =>
  Object.values(photos)
    .filter(info => !info.urls)
    .map(info => info.file);

/**
 * Exposes `virtual:lina-photos` with the published URLs (see `photoUrls`).
 *
 * A production build requires every photo to have its URLs: otherwise it fails
 * and lists the photos to publish from Revelado (Vercel then keeps the previous
 * deployment). It also drops public/photos from the output, so the originals
 * and anything else left in that folder are never published.
 */
export const photosPlugin = (): Plugin => {
  let config: ResolvedConfig;

  return {
    name: 'lina-photos',
    configResolved(resolved) {
      config = resolved;
    },
    buildStart() {
      if (config.command !== 'build') return;

      const missing = unpublished();

      if (missing.length) {
        this.error(
          `${missing.length} photo(s) have no published URLs in Sanity: ${missing.join(', ')}. ` +
            'Publish from Revelado ("Publicar") and build again.',
        );
      }
    },
    async closeBundle() {
      if (config.command === 'build') {
        await rm(resolve(config.root, config.build.outDir, 'photos'), { recursive: true, force: true });
      }
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;

      return `export const photoUrls = ${JSON.stringify(photoUrls())};`;
    },
  };
};
