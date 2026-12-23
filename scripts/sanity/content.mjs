/**
 * The site's content (categories, photos and projects) as it lives in Sanity
 * and as the site reads it.
 *
 * The site never talks to Sanity while it runs: `pnpm content` (scripts/sanity/pull.mjs)
 * downloads everything once, checks it and writes src/content/generated/content.json,
 * which src/content/photos.ts and src/content/projects.ts import. That JSON is
 * the "site format" below; `toDocuments` turns it into Sanity documents (for
 * the first import) and `QUERY` turns Sanity documents back into it.
 *
 * Site format:
 *   categories: [{ id, slug, label, title, voice, intro?,
 *                 services: [{ title, description, photo: key }] }]     in display order
 *   photos:     { [key]: { file, dimensions: [w, h], title, description, region?,
 *                 latitude?, longitude?, altitude?, camera?, watermark, provisional, urls? } }
 *   projects:   [{ slug, category, title, subtitle, summary, text?, facts,
 *                 preview: [[key]], cover, coverPosition?, gallery: [[key]],
 *                 blueToColor?, cyanotype?, isExample? }]               in display order
 *
 * latitude and longitude are { degrees, minutes, hemisphere } (N/S and O/E):
 * JSON cannot write -0, so the sign of "0°30′S" has to be a letter.
 *
 * facts: without "Fotos", which the project page counts itself (the first import stored it in Sanity).
 *
 * services: only the ones on. Sanity keeps a list per category (`services`); a category not saved since there was only
 * one still has it in `service`.
 *
 * urls: the signed Cloudinary URL of each size, written by the Revelado app
 * when it publishes. The site only serves these: it never signs URLs itself.
 */

/** Sanity HTTP API version (a date, see https://www.sanity.io/docs/api-versioning). */
export const API_VERSION = '2025-02-19';

/** Every published document, already in the site format (nulls are dropped by `clean`). */
export const QUERY = `{
  "categories": *[_type == "category"] | order(order asc) {
    "id": key, "slug": slug.current, label, title, voice, intro,
    "services": select(
      defined(services) => services[enabled == true] { title, description, "photo": photo->key },
      service.enabled == true => [service { title, description, "photo": photo->key }],
      []
    )
  },
  "photos": *[_type == "photo"] {
    key, file, "dimensions": [width, height], title, description, region,
    latitude, longitude, altitude, camera, "watermark": coalesce(watermark, true),
    "provisional": coalesce(provisional, false), urls
  },
  "projects": *[_type == "project"] | order(order asc) {
    "slug": slug.current, "category": category->key, title, subtitle, summary, text,
    "facts": facts[label != "Fotos"] { label, value },
    "previewRows": preview[] { "photos": photos[]->key },
    "cover": cover->key, coverPosition,
    "galleryRows": gallery[] { "photos": photos[]->key },
    "blueToColor": blueToColor->key, cyanotype, isExample
  }
}`;

/** Drops null, undefined, empty strings and `_`-prefixed keys, recursively (GROQ returns null for missing fields). */
export const clean = value => {
  if (Array.isArray(value)) return value.map(clean);

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k, v]) => !k.startsWith('_') && v !== null && v !== undefined && v !== '')
        .map(([k, v]) => [k, clean(v)]),
    );
  }

  return value;
};

/** The query result → site format. */
export const fromQuery = result => {
  const photos = {};

  for (const { key, ...photo } of result.photos) photos[key] = clean(photo);

  return {
    categories: clean(result.categories),
    photos,
    projects: result.projects.map(({ previewRows, galleryRows, ...p }) => ({
      ...clean(p),
      preview: (previewRows ?? []).map(row => row.photos ?? []),
      gallery: (galleryRows ?? []).map(row => row.photos ?? []),
    })),
  };
};

/**
 * Checks what the site relies on, so a broken edit in Sanity fails the build
 * with a clear message instead of publishing a broken page.
 */
export const validate = content => {
  const errors = [];
  const keys = new Set(Object.keys(content.photos));
  const categoryIds = new Set(content.categories.map(c => c.id));
  const need = (ok, message) => ok || errors.push(message);

  need(keys.has('lina'), 'Missing the "lina" photo (the portrait on the home page).');

  for (const c of content.categories) need(c.id && c.slug && c.label, `Incomplete category: ${JSON.stringify(c)}`);

  need(
    content.categories.some(c => c.services.length),
    'No services: turn on at least one service of a category in Revelado.',
  );

  // /cotizar tells the services apart by their title.
  const titles = new Set();

  for (const { label, services } of content.categories) {
    for (const service of services) {
      const where = `Service "${service.title ?? ''}" of "${label}"`;

      need(service.title && service.description, `${where}: missing title or description.`);
      need(keys.has(service.photo), `${where}: missing photo.`);
      need(!titles.has(service.title), `${where}: another service has the same title.`);
      titles.add(service.title);
    }
  }

  for (const [key, p] of Object.entries(content.photos)) {
    need(p.file && p.title && p.description, `Photo "${key}": missing file, title or description.`);
    need(
      p.dimensions?.every(n => n > 0),
      `Photo "${key}": missing width and height.`,
    );
    need(
      !p.urls ||
        ['page', 'tiny', 'small', 'thumb', 'large', 'full', 'view'].every(size => p.urls[size]?.startsWith('https://')),
      `Photo "${key}": incomplete signed URLs (publish again from Revelado).`,
    );
  }

  const slugs = new Set();

  for (const p of content.projects) {
    const where = `Project "${p.slug ?? p.title}"`;

    need(p.slug && !slugs.has(p.slug), `${where}: missing or repeated slug.`);
    slugs.add(p.slug);
    need(categoryIds.has(p.category), `${where}: its category does not exist.`);
    need(p.title && p.summary, `${where}: missing title or summary.`);
    need(keys.has(p.cover), `${where}: missing cover.`);

    for (const id of [...p.preview.flat(), ...p.gallery.flat(), ...(p.blueToColor ? [p.blueToColor] : [])]) {
      need(keys.has(id), `${where}: uses a photo that does not exist or was deleted (${id}).`);
    }
  }

  if (errors.length) throw new Error(`The content has errors:\n- ${errors.join('\n- ')}`);

  return content;
};

const ref = (type, id) => ({ _type: 'reference', _ref: `${type}-${id}` });

const rows = (name, list) =>
  list.map((row, i) => ({
    _key: `${name}${i}`,
    _type: 'photoRow',
    photos: row.map((id, j) => ({ _key: `${name}${i}-${j}`, ...ref('photo', id) })),
  }));

/** Site format → Sanity documents with stable IDs (category-<id>, photo-<key>, project-<slug>). */
export const toDocuments = content =>
  [
    ...content.categories.map((c, order) => ({
      _id: `category-${c.id}`,
      _type: 'category',
      key: c.id,
      slug: { _type: 'slug', current: c.slug },
      label: c.label,
      title: c.title,
      voice: c.voice,
      intro: c.intro,
      services: c.services.map((s, i) => ({
        _key: `service${i}`,
        _type: 'service',
        enabled: true,
        ...s,
        photo: ref('photo', s.photo),
      })),
      order,
    })),
    ...Object.entries(content.photos).map(([key, { dimensions, ...p }]) => ({
      _id: `photo-${key}`,
      _type: 'photo',
      key,
      width: dimensions[0],
      height: dimensions[1],
      ...p,
    })),
    ...content.projects.map((p, order) => ({
      _id: `project-${p.slug}`,
      _type: 'project',
      slug: { _type: 'slug', current: p.slug },
      order,
      category: ref('category', p.category),
      title: p.title,
      subtitle: p.subtitle,
      summary: p.summary,
      text: p.text,
      facts: p.facts.map((f, i) => ({ _key: `fact${i}`, _type: 'fact', ...f })),
      preview: rows('preview', p.preview),
      cover: ref('photo', p.cover),
      coverPosition: p.coverPosition,
      gallery: rows('gallery', p.gallery),
      blueToColor: p.blueToColor && ref('photo', p.blueToColor),
      cyanotype: p.cyanotype,
      isExample: p.isExample,
    })),
  ].map(doc => Object.fromEntries(Object.entries(doc).filter(([, v]) => v !== undefined)));

/** Sanity settings from the environment (.env.local or Vercel). The project ID and dataset are not secret. */
export const sanityEnv = () => ({
  projectId: process.env.SANITY_PROJECT_ID,
  dataset: process.env.SANITY_DATASET || 'production',
  token: process.env.SANITY_WRITE_TOKEN,
});
