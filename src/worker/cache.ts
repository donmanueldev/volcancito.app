const rules: [prefix: string, value: string][] = [
  ['/_astro/', 'public, max-age=31536000, immutable'],
  ['/clips/', 'public, max-age=86400, stale-while-revalidate=604800'],
];

export function cacheControlFor(pathname: string): string | null {
  return rules.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;
}
