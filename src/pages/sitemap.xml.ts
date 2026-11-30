import type { APIRoute } from 'astro';
import { absoluteUrl, pages } from '../lib/site';

export const sitemap = (lastmod: string) => {
  const urls = pages
    .map(({ path }) => `  <url><loc>${absoluteUrl(path)}</loc><lastmod>${lastmod}</lastmod></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
};

export const GET: APIRoute = () =>
  new Response(sitemap(new Date().toISOString().slice(0, 10)), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
