/**
 * Photo catalog: Lina's photographs.
 *
 * The catalog lives in Sanity (README → Content in Sanity): `pnpm content`
 * downloads it into generated/content.json before `pnpm dev` and `pnpm build`.
 * Photos are uploaded, versioned and signed from the desktop app Revelado,
 * which saves each photo's signed URLs in Sanity (`urls`). Only `pnpm dev`
 * without them falls back to `public/photos/<file>` (not committed to git,
 * except lina.jpg); if a file is missing, the `Photo` component shows a dark
 * placeholder with the description.
 */
import content from './generated/content.json';

/** A photo's key in the catalog ("riverHouses"), the `key` field of its Sanity document. */
export type PhotoId = string;

/**
 * Camera settings of a photo ("datos de toma"). Any of them may be missing;
 * the viewer shows the ones it has.
 */
export type CameraSettings = {
  iso?: number;
  /** Exposure time as written by photographers: '1/250', '1/8', '2' (seconds). */
  exposure?: string;
  /** f-number: 5.6 → f/5.6. */
  aperture?: number;
  /** Focal length in millimeters. */
  focalLength?: number;
};

export type PhotoInfo = {
  file: string;
  /** Width and height of the file, so the enlarged view shows the whole photo without waiting for it to load. */
  dimensions: [number, number];
  /** Alt text. */
  description: string;
  /** Short name for the enlarged-photo caption. */
  title: string;
  /** Caption's second voice (region, client, technique). */
  region?: string;
  /**
   * Coordinates in degrees and minutes: [latitude degrees, minutes, longitude
   * degrees, minutes]. North and west are positive; south and east take
   * negative degrees: [4, 38, 75, 29] = 4°38′N 75°29′O, [-1, 30, 71, 30] =
   * 1°30′S 71°30′O, and 0°30′S is [-0, 30, 71, 30]. Sanity stores each part
   * with its hemisphere letter (see `toPhoto`).
   */
  coordinates?: [number, number, number, number];
  altitude?: string;
  /**
   * Camera settings (from the RAW or the export's metadata). The enlarged view
   * only shows its "datos de toma" button when the photo has at least one.
   */
  camera?: CameraSettings;
  /**
   * Whether the delivered versions carry the LN watermark (Lina's work). Without
   * it the photo only exists in the `page` version (her portrait), whatever
   * size is asked for; see build/photos-plugin.ts.
   */
  watermark: boolean;
  provisional: boolean;
  /**
   * Signed Cloudinary URL of every size, saved by Revelado when it publishes.
   * A production build requires them for every photo (build/photos-plugin.ts).
   */
  urls?: Record<'page' | 'tiny' | 'small' | 'thumb' | 'large' | 'full' | 'view', string>;
};

/** Degrees and minutes with their hemisphere, as stored in Sanity: JSON cannot write -0. */
type StoredCoordinate = { degrees: number; minutes: number; hemisphere: string };

type StoredPhoto = Omit<PhotoInfo, 'coordinates' | 'dimensions'> & {
  dimensions: Array<number>;
  latitude?: StoredCoordinate;
  longitude?: StoredCoordinate;
};

/** Degrees with the sign the catalog uses: south and east are negative (0° south is -0). */
const signed = ({ degrees, hemisphere }: StoredCoordinate, negative: string) =>
  hemisphere === negative ? -degrees : degrees;

const toPhoto = ({ dimensions, latitude, longitude, ...photo }: StoredPhoto): PhotoInfo => ({
  ...photo,
  dimensions: [dimensions[0], dimensions[1]],
  ...(latitude &&
    longitude && {
      coordinates: [signed(latitude, 'S'), latitude.minutes, signed(longitude, 'E'), longitude.minutes],
    }),
});

export const photos: Record<PhotoId, PhotoInfo> = Object.fromEntries(
  Object.entries(content.photos as Record<PhotoId, StoredPhoto>).map(([id, photo]) => [id, toPhoto(photo)]),
);

/** Negative degrees are south (latitude) or east (longitude); -0 counts too. */
const isNegative = (degrees: number) => degrees < 0 || Object.is(degrees, -0);

/** Signed minutes of a coordinate: north and west positive, south and east negative. */
export const toMinutes = (degrees: number, minutes: number) =>
  (isNegative(degrees) ? -1 : 1) * (Math.abs(degrees) * 60 + minutes);

const formatPart = (degrees: number, minutes: number, positive: string, negative: string) =>
  `${Math.abs(degrees)}°${String(minutes).padStart(2, '0')}′${isNegative(degrees) ? negative : positive}`;

/** [-1, 30, 71, 30] → "1°30′S 71°30′O". */
export const formatCoordinates = ([latG, latM, lonG, lonM]: [number, number, number, number]) =>
  `${formatPart(latG, latM, 'N', 'S')} ${formatPart(lonG, lonM, 'O', 'E')}`;

/** Camera settings as short labels, in the order photographers read them: ['ISO 100', '1/250 s', 'f/5.6', '18 mm']. */
export const formatCamera = (camera?: CameraSettings): Array<string> =>
  camera
    ? [
        camera.iso !== undefined && `ISO ${camera.iso}`,
        camera.exposure && `${camera.exposure} s`,
        camera.aperture !== undefined && `f/${camera.aperture}`,
        camera.focalLength !== undefined && `${camera.focalLength} mm`,
      ].filter((label): label is string => Boolean(label))
    : [];
