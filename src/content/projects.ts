import content from './generated/content.json';

import type { PhotoId } from './photos.ts';

/**
 * A row of photos. Each one keeps its own proportions (`dimensions` in the
 * photo catalog): they share the row's height and split its width, so none is
 * cropped. On mobile, rows of three or four photos are split in two.
 */
export type PhotoRow = Array<PhotoId>;

export type Fact = { label: string; value: string };

/**
 * Categories, photos and projects live in Sanity (README → Content in Sanity);
 * `pnpm content` downloads them into generated/content.json, which this module
 * and photos.ts read. Everything below works on that data.
 */
export type Category = {
  /** Stable key ("landscape"), the `key` field of its Sanity document. */
  id: string;
  /** URL of its page: /categorias/<slug>. */
  slug: string;
  /** Short name for the category chips. */
  label: string;
  /** First word of the divider, in Bricolage. */
  title: string;
  /** Second voice of the divider, in Instrument Serif. Named like the folders of the original photos. */
  voice: string;
  /** Optional introduction on the category page, written by Lina. */
  intro?: string;
  /** The services it offers on /servicios and /cotizar, in order. */
  services: Array<{ title: string; description: string; photo: PhotoId }>;
};

export type Project = {
  slug: string;
  category: Category['id'];
  title: string;
  subtitle: string;
  summary: string;
  /** Extra paragraphs on the project page. */
  text?: Array<string>;
  /** Written in Sanity. "Fotos" is not one of them: the project page counts the photos. */
  facts: Array<Fact>;
  /** Rows shown in the portfolio (home page). */
  preview: Array<PhotoRow>;
  /** Full-bleed photo on the project page. */
  cover: PhotoId;
  /** Crop of the cover (CSS object-position), for vertical photos in the wide frame. */
  coverPosition?: string;
  /** Rows on the project page. */
  gallery: Array<PhotoRow>;
  /** Shows the same photo as a cyanotype and in color. */
  blueToColor?: PhotoId;
  /** The series reveals from blue to color on hover. */
  cyanotype?: boolean;
  /** Example project (not real work yet). */
  isExample?: boolean;
};

/** Categories in display order (Sanity: the `order` field). */
export const categories = content.categories as Array<Category>;

/** Projects in catalog order (Sanity: the `order` field), which also sets "next" and "previous". */
export const projects = content.projects as Array<Project>;

export const findProject = (slug?: string) => projects.find(p => p.slug === slug);

/** The project's unique photos, in the order they appear on its page. */
export const projectPhotos = (p: Project): Array<PhotoId> => {
  const all = [p.cover, ...p.gallery.flat()];

  return all.filter((id, i) => all.indexOf(id) === i);
};

export const nextProject = (p: Project) => projects[(projects.indexOf(p) + 1) % projects.length];

export const previousProject = (p: Project) => projects[(projects.indexOf(p) - 1 + projects.length) % projects.length];

export const categoryOf = (p: Project) => categories.find(c => c.id === p.category)!;

/** Projects of a category, in catalog order. */
export const categoryProjects = (c: Category) => projects.filter(p => p.category === c.id);

/** Categories with at least one project: only these have a page and a chip. */
export const activeCategories = () => categories.filter(c => categoryProjects(c).length > 0);

export const findCategory = (slug?: string) => activeCategories().find(c => c.slug === slug);

export const categoryPath = (c: Category) => `/categorias/${c.slug}`;

/** The unique photos of a category's projects. */
export const categoryPhotoCount = (c: Category) => new Set(categoryProjects(c).flatMap(projectPhotos)).size;

/** The categories before and after this one (wrapping around), among those with projects. */
export const neighborCategories = (c: Category) => {
  const list = activeCategories();
  const i = list.indexOf(c);

  return {
    previous: list[(i - 1 + list.length) % list.length],
    next: list[(i + 1) % list.length],
  };
};
