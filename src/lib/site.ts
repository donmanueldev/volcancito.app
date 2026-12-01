export const site = {
  name: 'Volcancito',
  url: 'https://volcancito.app',
  title: 'Volcancito · App para aprender a leer y contar, jugando',
  description:
    'App gratis para niñas y niños de 3 a 8 años: vocales, letras, sílabas, números y Nicaragua en juegos cortos con voz. Sin anuncios y funciona sin internet.',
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
  studio: {
    name: 'Momotombo Devs',
    url: 'https://momotombo.dev',
    logo: 'https://momotombo.dev/isotipo.svg',
    sameAs: [
      'https://www.instagram.com/momotombo.dev/',
      'https://www.linkedin.com/company/momotombodevs',
      'https://x.com/momotombodevs',
      'https://github.com/momotombodevs',
    ],
  },
} as const;

export type StoreId = 'appStore' | 'googlePlay';

export const stores: Record<StoreId, { name: string; url: string | null; live: boolean }> = {
  appStore: { name: 'App Store', url: null, live: false },
  googlePlay: {
    name: 'Google Play',
    url: 'https://play.google.com/store/apps/details?id=dev.momotombo.app.volcancito',
    live: false,
  },
};

export const liveStoreUrls = Object.values(stores)
  .filter((store) => store.live && store.url)
  .map((store) => store.url as string);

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
