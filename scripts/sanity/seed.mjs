/* eslint-disable no-console -- CLI script: progress goes to the terminal. */
/**
 * pnpm sanity:seed: one-time import of the content that used to live in
 * src/content/photos.ts and projects.ts (now scripts/sanity/seed-content.json)
 * into Sanity.
 *
 *   pnpm sanity:seed             create the documents that do not exist yet
 *   pnpm sanity:seed --replace   also overwrite the ones that exist (loses edits made in Sanity)
 *   pnpm sanity:seed --dry-run   only print what it would send
 *
 * Needs SANITY_PROJECT_ID and SANITY_WRITE_TOKEN (a token with Editor rights,
 * Sanity → API → Tokens) in .env.local. It never prints the token. Document IDs
 * are stable (category-<id>, photo-<key>, project-<slug>), so running it twice
 * does not duplicate anything.
 */
import { readFile } from 'node:fs/promises';

import { API_VERSION, sanityEnv, toDocuments, validate } from './content.mjs';

const replace = process.argv.includes('--replace');
const dryRun = process.argv.includes('--dry-run');
const { projectId, dataset, token } = sanityEnv();

const content = validate(JSON.parse(await readFile(new URL('./seed-content.json', import.meta.url), 'utf8')));
const documents = toDocuments(content);
const mutations = documents.map(doc => (replace ? { createOrReplace: doc } : { createIfNotExists: doc }));

if (dryRun) {
  console.log(JSON.stringify(mutations, null, 2));
  console.log(`\n${mutations.length} documents (dry run, nothing sent).`);
  process.exit(0);
}

if (!projectId || !token) {
  console.error('Missing SANITY_PROJECT_ID or SANITY_WRITE_TOKEN in .env.local (README → Content in Sanity).');
  process.exit(1);
}

const response = await fetch(`https://${projectId}.api.sanity.io/v${API_VERSION}/data/mutate/${dataset}`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ mutations }),
});

if (!response.ok) {
  console.error(`Sanity answered ${response.status}: ${(await response.text()).slice(0, 500)}`);
  process.exit(1);
}

const types = Object.groupBy(documents, d => d._type);

console.log(
  `✓ ${replace ? 'Created or replaced' : 'Created (if missing)'} in ${projectId}/${dataset}: ` +
    `${types.category.length} categories, ${types.photo.length} photos, ${types.project.length} projects.`,
);
