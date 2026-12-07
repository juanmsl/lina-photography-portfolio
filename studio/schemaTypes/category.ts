import { defineField, defineType } from 'sanity';

/** A portfolio category (paisaje, arquitectura…). Only categories with projects get a page on the site. */
export const category = defineType({
  name: 'category',
  title: 'Categoría',
  type: 'document',
  fields: [
    defineField({ name: 'label', title: 'Nombre corto', description: 'El de los chips: Paisaje.', type: 'string', validation: r => r.required() }),
    defineField({
      name: 'title',
      title: 'Título',
      description: 'Primera palabra del separador, en Bricolage: Fotografía.',
      type: 'string',
      validation: r => r.required(),
    }),
    defineField({
      name: 'voice',
      title: 'Segunda voz',
      description: 'Segunda parte del separador, en Instrument Serif: de paisaje.',
      type: 'string',
      validation: r => r.required(),
    }),
    defineField({ name: 'intro', title: 'Introducción', description: 'Opcional, en la página de la categoría.', type: 'text', rows: 3 }),
    defineField({
      name: 'slug',
      title: 'Dirección',
      description: '/categorias/<dirección>',
      type: 'slug',
      options: { source: 'label' },
      validation: r => r.required(),
    }),
    defineField({ name: 'order', title: 'Orden', type: 'number', validation: r => r.required().integer().min(0) }),
    defineField({
      name: 'key',
      title: 'Clave',
      description: 'Identificador interno (landscape). No lo cambies.',
      type: 'string',
      validation: r => r.required(),
    }),
  ],
  orderings: [{ title: 'Orden', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'label', subtitle: 'slug.current' } },
});
