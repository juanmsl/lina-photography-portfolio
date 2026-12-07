import { esESLocale } from '@sanity/locale-es-es';
import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';

import { schemaTypes } from './schemaTypes';

/**
 * Sanity Studio for the portfolio content (categories, projects and photos):
 * a web editor to change titles, descriptions and places by hand. The desktop
 * app writes to the same dataset. The site reads it at build time (pnpm content).
 */
export default defineConfig({
  name: 'lina-nieto',
  title: 'Lina Nieto · Portafolio',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  plugins: [
    structureTool({
      structure: S =>
        S.list()
          .title('Contenido')
          .items([
            S.documentTypeListItem('project').title('Proyectos'),
            S.documentTypeListItem('category').title('Categorías'),
            S.documentTypeListItem('photo').title('Fotos'),
          ]),
    }),
    visionTool(),
    esESLocale(),
  ],
  schema: { types: schemaTypes },
});
