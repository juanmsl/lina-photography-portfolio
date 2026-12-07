import { defineArrayMember, defineField, defineType } from 'sanity';

/**
 * A row of photos. Each photo keeps its own proportions: they share the row's
 * height and split its width, so none is cropped.
 */
export const photoRow = defineType({
  name: 'photoRow',
  title: 'Fila de fotos',
  type: 'object',
  fields: [
    defineField({
      name: 'photos',
      title: 'Fotos',
      type: 'array',
      of: [defineArrayMember({ type: 'reference', to: [{ type: 'photo' }] })],
      validation: r => r.required().min(1).max(4),
    }),
  ],
  preview: {
    select: { a: 'photos.0.title', b: 'photos.1.title', c: 'photos.2.title', d: 'photos.3.title' },
    prepare: ({ a, b, c, d }) => ({ title: [a, b, c, d].filter(Boolean).join(' · ') || 'Fila vacía' }),
  },
});

const rows = (name: string, title: string, description: string) =>
  defineField({
    name,
    title,
    description,
    type: 'array',
    of: [defineArrayMember({ type: 'photoRow' })],
    validation: r => r.required().min(1),
  });

/** A project: its page at /proyectos/<slug>, its preview on the home page and its place in its category. */
export const project = defineType({
  name: 'project',
  title: 'Proyecto',
  type: 'document',
  fieldsets: [{ name: 'advanced', title: 'Avanzado', options: { collapsible: true, collapsed: true } }],
  fields: [
    defineField({ name: 'title', title: 'Título', type: 'string', validation: r => r.required() }),
    defineField({ name: 'subtitle', title: 'Subtítulo', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'category',
      title: 'Categoría',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: r => r.required(),
    }),
    defineField({ name: 'summary', title: 'Resumen', type: 'text', rows: 3, validation: r => r.required() }),
    defineField({
      name: 'text',
      title: 'Párrafos',
      description: 'Texto adicional en la página del proyecto, un párrafo por elemento.',
      type: 'array',
      of: [defineArrayMember({ type: 'text', rows: 4 })],
    }),
    defineField({
      name: 'facts',
      title: 'Ficha',
      description: 'Datos cortos: Tipo, Lugar, Cliente, Año…',
      type: 'array',
      of: [
        defineArrayMember({
          name: 'fact',
          type: 'object',
          fields: [
            defineField({ name: 'label', title: 'Dato', type: 'string', validation: r => r.required() }),
            defineField({ name: 'value', title: 'Valor', type: 'string', validation: r => r.required() }),
          ],
          preview: { select: { title: 'label', subtitle: 'value' } },
        }),
      ],
    }),
    defineField({
      name: 'cover',
      title: 'Portada',
      type: 'reference',
      to: [{ type: 'photo' }],
      validation: r => r.required(),
    }),
    defineField({
      name: 'coverPosition',
      title: 'Encuadre de la portada',
      description: 'Para fotos verticales en el marco ancho (posición CSS). Ej.: 50% 35%',
      type: 'string',
    }),
    rows('preview', 'Vista previa', 'Filas que se ven en el portafolio (página de inicio).'),
    rows('gallery', 'Galería', 'Filas de la página del proyecto (la portada va aparte).'),
    defineField({
      name: 'slug',
      title: 'Dirección',
      description: '/proyectos/<dirección>',
      type: 'slug',
      options: { source: 'title' },
      validation: r => r.required(),
    }),
    defineField({
      name: 'order',
      title: 'Orden',
      description: 'Posición en el catálogo; también decide el proyecto anterior y el siguiente.',
      type: 'number',
      validation: r => r.required().integer().min(0),
    }),
    defineField({
      name: 'isExample',
      title: 'Proyecto de ejemplo',
      description: 'Todavía no es trabajo real.',
      type: 'boolean',
      fieldset: 'advanced',
    }),
    defineField({
      name: 'cyanotype',
      title: 'Serie en cianotipia',
      description: 'La serie pasa del azul al color al pasar el cursor.',
      type: 'boolean',
      fieldset: 'advanced',
    }),
    defineField({
      name: 'blueToColor',
      title: 'Del azul al color',
      description: 'Muestra esta foto en cianotipia y a color.',
      type: 'reference',
      to: [{ type: 'photo' }],
      fieldset: 'advanced',
    }),
  ],
  orderings: [{ title: 'Orden', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: {
    select: { title: 'title', category: 'category.label', order: 'order' },
    prepare: ({ title, category, order }) => ({ title, subtitle: [`#${order}`, category].filter(Boolean).join(' · ') }),
  },
});
