import { defineField, defineType } from 'sanity';

/** Degrees and minutes with their hemisphere letter (JSON cannot write -0, so the sign is a letter). */
const coordinate = (name: string, title: string, hemispheres: Array<{ title: string; value: string }>) =>
  defineField({
    name,
    title,
    type: 'object',
    fieldset: 'place',
    options: { columns: 3 },
    fields: [
      defineField({ name: 'degrees', title: 'Grados', type: 'number', validation: r => r.required().min(0).max(180) }),
      defineField({ name: 'minutes', title: 'Minutos', type: 'number', validation: r => r.required().min(0).max(59) }),
      defineField({
        name: 'hemisphere',
        title: 'Hemisferio',
        type: 'string',
        options: { list: hemispheres, layout: 'radio', direction: 'horizontal' },
        validation: r => r.required(),
      }),
    ],
  });

/**
 * One of Lina's photos. The file itself lives in Cloudinary (uploaded by
 * `pnpm cloudinary:setup`, later by the desktop app); this document holds what
 * the site shows about it. The site reads it with scripts/sanity/content.mjs.
 */
export const photo = defineType({
  name: 'photo',
  title: 'Foto',
  type: 'document',
  fieldsets: [
    { name: 'place', title: 'Lugar', options: { collapsible: true } },
    { name: 'shot', title: 'Datos de toma', options: { collapsible: true, collapsed: true } },
    { name: 'file', title: 'Archivo', options: { collapsible: true, collapsed: true } },
  ],
  fields: [
    defineField({ name: 'title', title: 'Título', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'description',
      title: 'Descripción',
      description: 'Lo que se ve en la foto. Es el texto alternativo para lectores de pantalla y buscadores.',
      type: 'text',
      rows: 3,
      validation: r => r.required(),
    }),
    defineField({
      name: 'watermark',
      title: 'Con marca de agua',
      description: 'Apágala solo para fotos que se muestran sin marca, como el retrato de Lina.',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'provisional',
      title: 'Foto provisional',
      description: 'Se marca como provisional en el sitio y no se usa en las vistas previas de los enlaces.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({ name: 'region', title: 'Lugar', type: 'string', fieldset: 'place' }),
    coordinate('latitude', 'Latitud', [
      { title: 'Norte', value: 'N' },
      { title: 'Sur', value: 'S' },
    ]),
    coordinate('longitude', 'Longitud', [
      { title: 'Oeste', value: 'O' },
      { title: 'Este', value: 'E' },
    ]),
    defineField({ name: 'altitude', title: 'Altitud', description: 'Ej.: 80m', type: 'string', fieldset: 'place' }),
    defineField({
      name: 'camera',
      title: 'Cámara',
      type: 'object',
      fieldset: 'shot',
      options: { columns: 2 },
      fields: [
        defineField({ name: 'iso', title: 'ISO', type: 'number' }),
        defineField({ name: 'exposure', title: 'Exposición', description: 'Ej.: 1/250', type: 'string' }),
        defineField({ name: 'aperture', title: 'Apertura (f/)', type: 'number' }),
        defineField({ name: 'focalLength', title: 'Distancia focal (mm)', type: 'number' }),
      ],
    }),
    defineField({
      name: 'key',
      title: 'Clave',
      description: 'Identificador interno (riverHouses). No lo cambies: los proyectos y el código lo usan.',
      type: 'string',
      fieldset: 'file',
      validation: r => r.required().regex(/^[a-zA-Z][a-zA-Z0-9]*$/),
    }),
    defineField({
      name: 'file',
      title: 'Archivo',
      description: 'Nombre del archivo en public/photos y en Cloudinary (river-houses.jpg).',
      type: 'string',
      fieldset: 'file',
      validation: r => r.required(),
    }),
    defineField({ name: 'width', title: 'Ancho (px)', type: 'number', fieldset: 'file', validation: r => r.required().positive() }),
    defineField({ name: 'height', title: 'Alto (px)', type: 'number', fieldset: 'file', validation: r => r.required().positive() }),
  ],
  preview: {
    select: { title: 'title', file: 'file', region: 'region', watermark: 'watermark' },
    prepare: ({ title, file, region, watermark }) => ({
      title,
      subtitle: [file, region, watermark === false ? 'sin marca' : null].filter(Boolean).join(' · '),
    }),
  },
});
