import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID,
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // Hosted at https://lina-nieto.sanity.studio after `pnpm deploy` (pick another name if it is taken).
  studioHost: 'lina-nieto',
  deployment: { autoUpdates: true },
});
