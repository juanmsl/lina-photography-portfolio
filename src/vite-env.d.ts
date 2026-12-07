/// <reference types="vite/client" />

declare module 'virtual:lina-photos' {
  import type { PhotoId } from './content/photos';

  /**
   * Signed Cloudinary URL of every size of each photo that has them (build/photos-plugin.ts: from Sanity, or
   * signed with CLOUDINARY_URL), or null when no photo has any.
   */
  export const photoUrls: Partial<
    Record<PhotoId, Record<'page' | 'tiny' | 'small' | 'thumb' | 'large' | 'full' | 'view', string>>
  > | null;
}
