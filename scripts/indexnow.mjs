import { info } from 'node:console';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { URL, fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENDPOINT = 'https://api.indexnow.org/indexnow';
export const INDEXNOW_KEY = 'ba8f52e5a8ace6cf95bdf9273edecb6c';

export function sitemapUrls(xml) {
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].trim());
}

export function indexNowPayload(siteUrl, urlList) {
  const origin = new URL(siteUrl);
  return {
    host: origin.hostname,
    key: INDEXNOW_KEY,
    keyLocation: new URL(`/${INDEXNOW_KEY}.txt`, origin).toString(),
    urlList,
  };
}

async function submit() {
  const xml = readFileSync(join(ROOT, 'dist', 'sitemap.xml'), 'utf8');
  const urls = sitemapUrls(xml);
  const payload = indexNowPayload(urls[0], urls);
  const response = await globalThis.fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  info(`IndexNow ${response.status} for ${urls.length} URLs`);
  if (!response.ok) process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  await submit();
}
