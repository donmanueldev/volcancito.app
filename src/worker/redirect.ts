import { site } from '../lib/site';

const canonical = new URL(site.url);
const aliases = new Set(['volcancito.momotombo.dev', `www.${canonical.hostname}`]);

export function canonicalRedirect(url: URL): string | null {
  const isAlias = aliases.has(url.hostname);
  const isInsecureCanonical = url.hostname === canonical.hostname && url.protocol === 'http:';
  if (!isAlias && !isInsecureCanonical) return null;

  const target = new URL(url.pathname + url.search, canonical);
  return target.toString();
}
