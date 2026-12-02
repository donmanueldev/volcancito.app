import { cacheControlFor } from './cache';

describe('cacheControlFor', () => {
  it('caches hashed build assets for a year', () => {
    expect(cacheControlFor('/_astro/fonts/2fe999d83dd3eb28.woff2')).toBe(
      'public, max-age=31536000, immutable',
    );
  });

  it('caches clips for a day and revalidates in the background', () => {
    expect(cacheControlFor('/clips/hero.webm')).toBe(
      'public, max-age=86400, stale-while-revalidate=604800',
    );
  });

  it.each(['/', '/ayuda/', '/sitemap.xml', '/llms.txt'])('leaves %s to revalidate', (path) => {
    expect(cacheControlFor(path)).toBeNull();
  });
});
