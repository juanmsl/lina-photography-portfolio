/// <reference types="vite/client" />

declare module 'virtual:lina-photos' {
  import type { PhotoId } from './content/photos';

  /**
   * Signed Cloudinary URL of every size of each photo, as Revelado published them in Sanity
   * (build/photos-plugin.ts), or null when no photo has any (`pnpm dev` with the seed content).
   */
  export const photoUrls: Partial<
    Record<PhotoId, Record<'page' | 'tiny' | 'small' | 'thumb' | 'large' | 'full' | 'view', string>>
  > | null;
}
