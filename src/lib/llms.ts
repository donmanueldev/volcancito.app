import { faq, legal, modules, parentPoints } from './content';
import { absoluteUrl as link, pages, site } from './site';

const summary = () => [
  `# ${site.name}`,
  '',
  `> ${site.description}`,
  '',
  `${site.name} es una app educativa gratis para iPhone, iPad y Android, hecha en Nicaragua por ${site.studio.name}. Ayuda a niñas y niños de 3 a 8 años a aprender a leer, escribir y contar con rondas cortas de cinco preguntas, dibujos y voz en cada palabra. No tiene anuncios ni compras dentro de la app, y funciona sin internet. Sale muy pronto en App Store y Google Play.`,
  '',
  '## Juegos',
  '',
  ...modules.map((item) => `- ${item.name}`),
  '',
  '## Para padres',
  '',
  ...parentPoints.map((point) => `- ${point.title}: ${point.body}`),
  '',
  '## Páginas',
  '',
  ...pages.map(({ path, label }) => `- [${label}](${link(path)})`),
  '',
  '## Contacto',
  '',
  `- Soporte: ${site.supportEmail}`,
  `- Estudio: [${site.studio.name}](${site.studio.url})`,
];

export const llmsTxt = () =>
  [...summary(), '', `Versión completa: ${link('/llms-full.txt')}`, ''].join('\n');

export const llmsFullTxt = () =>
  [
    ...summary(),
    '',
    '## Preguntas frecuentes',
    '',
    ...faq.flatMap((item) => [`### ${item.q}`, '', item.a, '']),
    '## Privacidad (resumen)',
    '',
    ...legal.privacy.summary.map((line) => `- ${line}`),
    '',
  ].join('\n');
