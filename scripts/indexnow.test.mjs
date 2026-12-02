import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { describe, expect, it } from 'vitest';

import { INDEXNOW_KEY, indexNowPayload, sitemapUrls } from './indexnow.mjs';

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://volcancito.app/</loc><lastmod>2026-12-02</lastmod></url>
  <url><loc>https://volcancito.app/ayuda/</loc><lastmod>2026-12-02</lastmod></url>
</urlset>`;

describe('indexnow', () => {
  it('reads every loc from the sitemap', () => {
    expect(sitemapUrls(SITEMAP)).toEqual([
      'https://volcancito.app/',
      'https://volcancito.app/ayuda/',
    ]);
  });

  it('builds the payload with the host and the hosted key file', () => {
    const urls = sitemapUrls(SITEMAP);
    expect(indexNowPayload('https://volcancito.app', urls)).toEqual({
      host: 'volcancito.app',
      key: INDEXNOW_KEY,
      keyLocation: `https://volcancito.app/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    });
  });

  it('publishes a key file whose only content is the key', () => {
    const file = readFileSync(join(process.cwd(), 'public', `${INDEXNOW_KEY}.txt`), 'utf8');
    expect(file).toBe(INDEXNOW_KEY);
  });
});
