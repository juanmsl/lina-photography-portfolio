import { categories } from './projects';

import type { PhotoId } from './photos';

export type Service = { name: string; description: string; photo: PhotoId };

/** The services shown on the site ("Mostrar en el portafolio" in Revelado), of every category, in alphabetical order. */
export const services: Array<Service> = categories
  .flatMap(c => c.services.map(s => ({ name: s.title, description: s.description, photo: s.photo })))
  .sort((a, b) => a.name.localeCompare(b.name, 'es', { sensitivity: 'base', numeric: true }));

export const steps = [
  { title: 'Conversación', text: 'Me cuentas qué necesitas, dónde y cuándo.' },
  { title: 'Propuesta', text: 'Alcance, fechas y valor por escrito.' },
  { title: 'Sesión', text: 'En el lugar o en estudio.' },
  { title: 'Entrega', text: 'Selección editada en alta resolución.' },
];

export const faqs = [
  {
    question: '¿Cuánto cuesta una sesión?',
    answer:
      'Depende del alcance, el lugar y el uso de las fotos. Te envío una propuesta con el valor antes de empezar.',
  },
  {
    question: '¿Qué necesito para empezar?',
    answer: 'Contarme qué quieres fotografiar, para qué usarás las fotos y una fecha aproximada.',
  },
  {
    question: '¿Cuándo recibo las fotos?',
    answer: 'La fecha de entrega queda escrita en la propuesta, antes de la sesión.',
  },
  {
    question: '¿Cómo te contacto?',
    answer: 'Por el formulario de cotización o por WhatsApp. Respondo por el canal que prefieras.',
  },
];

/** The tiles on /cotizar: the same services. */
export const quoteOptions = services.map(s => ({ value: s.name, photo: s.photo }));
