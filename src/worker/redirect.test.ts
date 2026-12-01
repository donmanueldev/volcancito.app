import { canonicalRedirect } from './redirect';

describe('canonicalRedirect', () => {
  it.each([
    ['https://volcancito.momotombo.dev/privacidad/?a=1', 'https://volcancito.app/privacidad/?a=1'],
    ['https://www.volcancito.app/ayuda/', 'https://volcancito.app/ayuda/'],
    ['http://volcancito.app/', 'https://volcancito.app/'],
    ['http://volcancito.momotombo.dev/terminos/', 'https://volcancito.app/terminos/'],
  ])('sends %s to %s', (from, to) => {
    expect(canonicalRedirect(new URL(from))).toBe(to);
  });

  it.each([
    'https://volcancito.app/',
    'http://localhost:8787/',
    'https://volcancito-web.example.workers.dev/',
  ])('serves %s as is', (url) => {
    expect(canonicalRedirect(new URL(url))).toBeNull();
  });
});
