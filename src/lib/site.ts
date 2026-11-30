export const site = {
  name: 'Volcancito',
  url: 'https://volcancito.momotombo.dev',
  title: 'Volcancito · App para aprender a leer y contar, jugando',
  description:
    'App gratis para niñas y niños de 3 a 8 años: vocales, letras, sílabas, números y Nicaragua en juegos cortos con voz. Sin anuncios, sin compras y sin internet.',
  keywords: [
    'app para aprender a leer',
    'aprender a leer y contar',
    'juegos educativos para niños',
    'app educativa gratis',
    'aprender las vocales',
    'sílabas para niños',
    'trazar letras y números',
    'lectoescritura preescolar',
    'app infantil sin anuncios',
    'app educativa Nicaragua',
  ],
  supportEmail: 'soporte@momotombo.dev',
  studio: { name: 'Momotombo Devs', url: 'https://momotombo.dev' },
} as const;

export const nav = [
  { href: '/#como', label: 'Cómo se juega' },
  { href: '/#papas', label: 'Para padres' },
  { href: '/#palabras', label: 'Nicaragua' },
  { href: '/#preguntas', label: 'Preguntas' },
] as const;
