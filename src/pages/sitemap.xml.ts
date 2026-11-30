import type { APIRoute } from 'astro';
import { site } from '../lib/site';

const paths = ['/', '/pantallas/', '/ayuda/', '/privacidad/', '/terminos/', '/borrar-cuenta/'];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = paths
    .map(
      (path) => `  <url><loc>${new URL(path, site.url)}</loc><lastmod>${lastmod}</lastmod></url>`,
    )
    .join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
