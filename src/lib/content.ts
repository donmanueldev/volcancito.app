import legalJson from '../generated/legal.json';

export type LegalDoc = { title: string; updated: string; summary: string[]; html: string };

export const legal = legalJson as { terms: LegalDoc; privacy: LegalDoc };

export const modulesById = {
  vocales: { name: 'Vocales', color: 'bg-module-vocales' },
  abecedario: { name: 'Abecedario', color: 'bg-module-abecedario' },
  silabas: { name: 'Sílabas', color: 'bg-module-silabas' },
  numeros: { name: 'Números', color: 'bg-module-numeros' },
  sumas: { name: 'Sumas', color: 'bg-module-sumas' },
  memoria: { name: 'Memoria', color: 'bg-module-memoria' },
  trazar: { name: 'Trazar', color: 'bg-module-trazar' },
  oraciones: { name: 'Oraciones', color: 'bg-module-oraciones' },
  nicaragua: { name: 'Nicaragua', color: 'bg-module-nicaragua' },
} as const;

export const modules = Object.values(modulesById);

export const parentPoints = [
  {
    title: 'Sin anuncios ni compras',
    body: 'Volcancito es gratis.',
  },
  {
    title: 'Funciona sin internet',
    body: 'Se juega en el carro o en el campo.',
  },
  {
    title: 'Tú pones el tiempo',
    body: '15, 30 o 45 minutos al día, o sin límite.',
  },
  {
    title: 'Un perfil por niño',
    body: 'Cada hermano con sus estrellas y su álbum.',
  },
  {
    title: 'Zona de padres con candado',
    body: 'Se abre resolviendo una multiplicación.',
  },
  {
    title: 'Tus datos, tu decisión',
    body: 'Borra un perfil o la cuenta desde la app.',
  },
] as const;

export const faq = [
  {
    q: '¿Qué es Volcancito?',
    a: 'Es una app gratis para que niñas y niños de 3 a 8 años aprendan a leer y a contar jugando. Tiene nueve juegos: vocales, abecedario, sílabas, números, sumas, memoria, trazar, oraciones y Nicaragua.',
  },
  {
    q: '¿Para qué edad es Volcancito?',
    a: 'Para niñas y niños de 3 a 8 años. Se puede jugar sin saber leer todavía: cada letra y palabra tiene dibujo y voz.',
  },
  {
    q: '¿Cuánto cuesta?',
    a: 'Nada. Volcancito es gratis, sin anuncios y sin compras dentro de la app. Si algún día cambia, te avisamos antes.',
  },
  {
    q: '¿Cuándo sale y en qué teléfonos funciona?',
    a: 'Sale muy pronto para iPhone, iPad y teléfonos Android, en App Store y Google Play.',
  },
  {
    q: '¿Funciona sin internet?',
    a: 'Sí. Los juegos y el progreso se guardan en el teléfono, así que se puede jugar sin conexión.',
  },
  {
    q: '¿Qué tiene de Nicaragua?',
    a: 'Las palabras y los dibujos son de aquí: el guardabarranco, el sacuanjoche, el gallo pinto, el quesillo, el Momotombo y el Güegüense, entre otros. Hay fichas con datos cortos que la app lee en voz alta.',
  },
  {
    q: '¿Cómo agrego a otro niño?',
    a: 'En la Zona de padres, baja hasta Perfiles y toca «+ Agregar niño». Cada niño tiene su propio progreso.',
  },
  {
    q: '¿Cómo cambio el tiempo de juego?',
    a: 'En la Zona de padres, en «Límite diario», elige 15, 30 o 45 minutos, o sin límite. También puedes activar la hora de descanso.',
  },
  {
    q: '¿Cómo borro los datos?',
    a: 'Para borrar a un niño, entra a Editar perfil. Para borrar todo, ve a Cuenta y toca «Borrar cuenta».',
  },
];
