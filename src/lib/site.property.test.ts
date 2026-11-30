import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { sitemap } from '../pages/sitemap.xml';
import { CLIPS, CLIP_FORMATS, clipFile } from './clips';
import { faq, legal, parentPoints } from './content';
import { llmsFullTxt, llmsTxt } from './llms';
import { absoluteUrl, footerColumns, nav, pages, site } from './site';

const ROOT = process.cwd();
const PAGE_DIR = join(ROOT, 'src/pages');
const CANONICAL_PAGE = /^\/(?:[a-z0-9-]+\/)*(?:#[a-z0-9-]+)?$/;
const STATIC_FILE = /^\/[a-z0-9-]+\.[a-z0-9.]+$/;

const internalHrefs = [
  ...nav.map((item) => item.href),
  ...footerColumns.flatMap((column) => column.links.map((link) => link.href)),
  ...pages.map((page) => page.path),
];

const pageFileFor = (path: string) => {
  const slug = path.replace(/^\/|\/$/g, '');
  return slug === '' ? join(PAGE_DIR, 'index.astro') : join(PAGE_DIR, `${slug}.astro`);
};

const anchorsOnHome = new Set(
  [...readFileSync(join(PAGE_DIR, 'index.astro'), 'utf8').matchAll(/\bid="([a-z0-9-]+)"/g)].map(
    (match) => match[1],
  ),
);

describe('bug a3d6d02: internal links use trailing-slash URLs', () => {
  it('every internal href is a canonical page path or a static file', () => {
    for (const href of internalHrefs) {
      expect(CANONICAL_PAGE.test(href) || STATIC_FILE.test(href), href).toBe(true);
    }
  });

  it('every internal page href points to an existing page and anchor', () => {
    for (const href of internalHrefs.filter((h) => CANONICAL_PAGE.test(h))) {
      const [path = '/', hash] = href.split('#');
      expect(existsSync(pageFileFor(path)), href).toBe(true);
      if (hash) expect(anchorsOnHome.has(hash), href).toBe(true);
    }
  });

  it('every static-file href is served by an endpoint or public/', () => {
    for (const href of internalHrefs.filter((h) => STATIC_FILE.test(h))) {
      const name = href.slice(1);
      expect(
        existsSync(join(PAGE_DIR, `${name}.ts`)) || existsSync(join(ROOT, 'public', name)),
      ).toBe(true);
    }
  });

  it('the sitemap lists every page once, absolute, with a trailing slash, for any build date', () => {
    fc.assert(
      fc.property(
        fc.date({ min: new Date('2000-01-01'), max: new Date('2999-12-31'), noInvalidDate: true }),
        (date) => {
          const lastmod = date.toISOString().slice(0, 10);
          const xml = sitemap(lastmod);
          const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
          expect(locs).toEqual(pages.map((page) => absoluteUrl(page.path)));
          for (const loc of locs) {
            expect(loc?.startsWith(`${site.url}/`)).toBe(true);
            expect(loc?.endsWith('/')).toBe(true);
          }
          expect(xml.match(/<lastmod>/g)).toHaveLength(pages.length);
          expect(xml).toContain(`<lastmod>${lastmod}</lastmod>`);
        },
      ),
    );
  });

  it('absoluteUrl keeps the trailing slash of any canonical path', () => {
    const segment = fc.stringMatching(/^[a-z0-9-]{1,12}$/);
    fc.assert(
      fc.property(fc.array(segment, { maxLength: 4 }), (segments) => {
        const path = `/${segments.map((s) => `${s}/`).join('')}`;
        const url = absoluteUrl(path);
        expect(url).toBe(`${site.url}${path}`);
        expect(url.endsWith('/')).toBe(true);
      }),
    );
  });
});

describe('invariant: one list of public pages', () => {
  it('the page list matches the routable .astro pages, minus 404', () => {
    const routable = readdirSync(PAGE_DIR)
      .filter((file) => file.endsWith('.astro') && file !== '404.astro')
      .map((file) => (file === 'index.astro' ? '/' : `/${file.replace('.astro', '')}/`))
      .sort();
    expect([...pages.map((page) => page.path)].sort()).toEqual(routable);
  });

  it('llms.txt links every public page', () => {
    for (const page of pages) expect(llmsTxt()).toContain(`(${absoluteUrl(page.path)})`);
  });
});

describe('bug 6dae313: the parents area is called «Zona de padres»', () => {
  const corpus = [
    site.title,
    site.description,
    ...faq.flatMap((item) => [item.q, item.a]),
    ...parentPoints.flatMap((point) => [point.title, point.body]),
    legal.terms.html,
    legal.privacy.html,
    ...legal.privacy.summary,
    llmsFullTxt(),
    ...readdirSync(PAGE_DIR)
      .filter((file) => file.endsWith('.astro'))
      .map((file) => readFileSync(join(PAGE_DIR, file), 'utf8')),
  ];

  it('no visible text says «papás»', () => {
    for (const text of corpus) expect(text).not.toMatch(/papás/i);
  });
});

describe('invariant: every clip ships in every format', () => {
  it('each clip id has a webm, an mp4 and a webp poster in public/', () => {
    for (const clip of CLIPS) {
      for (const format of CLIP_FORMATS) {
        expect(existsSync(join(ROOT, 'public', clipFile(clip, format))), `${clip}.${format}`).toBe(
          true,
        );
      }
    }
  });
});

describe('bug: llms.txt showed «TÃº» because it was served without a charset', () => {
  it('every .txt endpoint has a UTF-8 Content-Type rule in public/_headers', () => {
    const headers = readFileSync(join(ROOT, 'public/_headers'), 'utf8');
    const endpoints = readdirSync(PAGE_DIR)
      .filter((file) => file.endsWith('.txt.ts'))
      .map((file) => `/${file.replace(/\.ts$/, '')}`);
    expect(endpoints.length).toBeGreaterThan(0);
    for (const path of endpoints) {
      expect(headers, path).toMatch(
        new RegExp(
          `^${path.replace('.', '\\.')}\\n {2}Content-Type: text/plain; charset=utf-8$`,
          'm',
        ),
      );
    }
  });
});
