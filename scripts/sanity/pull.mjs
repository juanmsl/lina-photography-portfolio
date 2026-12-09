/* eslint-disable no-console -- CLI script: progress goes to the terminal. */
/**
 * pnpm content: downloads the published content from Sanity, checks it and
 * writes src/content/generated/content.json (ignored by git), which the site
 * imports. `pnpm dev` and `pnpm build` run it first, so every deploy ships what
 * is published in Sanity at that moment.
 *
 * Reads SANITY_PROJECT_ID and SANITY_DATASET (default "production") from
 * .env.local or the environment. The dataset is public, so reading needs no
 * token. Without SANITY_PROJECT_ID it falls back to scripts/sanity/seed-content.json
 * (the content before the move to Sanity, without published URLs), so `pnpm dev`
 * still runs with the local files; a production build then fails until the
 * content comes from Sanity.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { API_VERSION, QUERY, fromQuery, sanityEnv, validate } from './content.mjs';

const OUT = new URL('../../src/content/generated/content.json', import.meta.url);
const SEED = new URL('./seed-content.json', import.meta.url);

const { projectId, dataset } = sanityEnv();

const download = async () => {
  const url = new URL(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}`);

  url.searchParams.set('query', QUERY);
  url.searchParams.set('perspective', 'published');

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Sanity answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
  }

  return fromQuery((await response.json()).result);
};

let content;

if (projectId) {
  content = await download();
  console.log(`✓ Content from Sanity (${projectId}/${dataset})`);
} else {
  content = JSON.parse(await readFile(SEED, 'utf8'));
  console.warn('· SANITY_PROJECT_ID is not set: using scripts/sanity/seed-content.json (README → Content in Sanity)');
}

validate(content);
await mkdir(new URL('.', OUT), { recursive: true });
await writeFile(OUT, `${JSON.stringify(content, null, 2)}\n`);
console.log(
  `✓ ${content.categories.length} categories, ${Object.keys(content.photos).length} photos, ` +
    `${content.projects.length} projects → src/content/generated/content.json`,
);
