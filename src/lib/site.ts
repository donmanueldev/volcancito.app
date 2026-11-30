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

export const footerColumns = [
  {
    title: 'La app',
    links: nav.filter((item) => item.href !== '/#preguntas'),
  },
  {
    title: 'Ayuda',
    links: [
      { href: '/ayuda/', label: 'Preguntas y contacto' },
      { href: '/llms.txt', label: 'llms.txt' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/privacidad/', label: 'Privacidad' },
      { href: '/terminos/', label: 'Términos de uso' },
    ],
  },
] as const;

export const pages = [
  { path: '/', label: 'Inicio: qué es Volcancito, cómo se juega y preguntas de padres' },
  { path: '/ayuda/', label: 'Preguntas frecuentes y contacto' },
  { path: '/privacidad/', label: 'Política de privacidad' },
  { path: '/terminos/', label: 'Términos de uso' },
  { path: '/borrar-cuenta/', label: 'Cómo borrar la cuenta y los datos' },
] as const;

export const absoluteUrl = (path: string) => new URL(path, site.url).toString();
