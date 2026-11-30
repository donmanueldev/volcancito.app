import { expect, test, type Page } from '@playwright/test';

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 300) {
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(30);
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('the first screen says what Volcancito is and when it comes out', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Aprender a leer y contar, jugando.',
  );
  await expect(page.getByText('app gratis para niñas y niños de 3 a 8 años')).toBeVisible();
  const badges = page.getByRole('list', { name: 'Muy pronto en App Store y Google Play' }).first();
  await expect(badges).toBeVisible();
  await expect(badges.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('link', { name: 'Muy pronto' }).click();
  await expect(page).toHaveURL(/#descargar$/);
  await expect(page.getByRole('heading', { name: '¿Jugamos?' })).toBeInViewport();
});

test('the page has no audio demo left', async ({ page, request }) => {
  await expect(page.locator('[data-vowel-field], audio')).toHaveCount(0);
  expect((await request.get('/audio/vowels/a-0.mp3')).status()).toBe(404);
});

test('every phone shows a clip or a screenshot', async ({ page }) => {
  await scrollThrough(page);
  const phones = page.locator('main video[data-clip], main img[src*="_astro"]');
  expect(await phones.count()).toBeGreaterThanOrEqual(6);
  const posters = await page
    .locator('video[data-clip]')
    .evaluateAll((videos) => (videos as HTMLVideoElement[]).map((video) => video.poster));
  for (const poster of posters) expect(poster).not.toBe('');
});

test('the FAQ opens and is described for search engines', async ({ page }) => {
  const items = page.locator('#preguntas details');
  await expect(items).toHaveCount(9);
  const second = items.nth(1);
  await second.locator('summary').click();
  await expect(second).toHaveAttribute('open', '');
  const schema = await page
    .locator('script[type="application/ld+json"]')
    .evaluate((node) => JSON.parse(node.textContent ?? '[]'));
  const types = (schema as { '@type': string }[]).map((item) => item['@type']);
  expect(types).toEqual(
    expect.arrayContaining(['Organization', 'WebSite', 'MobileApplication', 'FAQPage']),
  );
});

test('the navigation reaches each section', async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) < 1024, 'section links show from desktop width');
  for (const [label, id] of [
    ['Cómo se juega', 'como'],
    ['Para padres', 'papas'],
    ['Nicaragua', 'palabras'],
    ['Preguntas', 'preguntas'],
  ]) {
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: label })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${id}$`));
    await expect(page.locator(`#${id} h2`).first()).toBeInViewport();
  }
});

test('every section appears and every picture loads', async ({ page }) => {
  await scrollThrough(page);
  await page.waitForTimeout(800);
  const hidden = await page
    .locator('[data-reveal]:not(.is-visible)')
    .evaluateAll(
      (nodes) => nodes.filter((node) => getComputedStyle(node).display !== 'none').length,
    );
  expect(hidden).toBe(0);

  const broken = await page
    .locator('img')
    .evaluateAll((images) =>
      (images as HTMLImageElement[])
        .filter((img) => img.offsetParent !== null && !(img.complete && img.naturalWidth > 0))
        .map((img) => img.currentSrc || img.src),
    );
  expect(broken).toEqual([]);

  for (const name of ['Sin anuncios ni compras', 'Funciona sin internet', 'Tú pones el tiempo']) {
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
  await expect(page.locator('#palabras li')).not.toHaveCount(0);
});

test('robots.txt and llms.txt are served for search and AI crawlers', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('User-agent: GPTBot');
  const llms = await request.get('/llms.txt');
  expect(llms.status()).toBe(200);
  expect(await llms.text()).toMatch(/^# Volcancito/);
  expect((await request.get('/llms-full.txt')).status()).toBe(200);
});

test('the footer links work', async ({ page, request }) => {
  const footer = page.locator('footer');
  await expect(footer.getByRole('link', { name: 'Borrar cuenta' })).toHaveCount(0);
  await expect(footer.getByText('CC BY-SA', { exact: false })).toHaveCount(0);
  await expect(footer.getByText('ElevenLabs', { exact: false })).toHaveCount(0);
  const hrefs = await footer
    .locator('a[href^="/"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  for (const href of new Set(hrefs.map((href) => href.split('#')[0] || '/'))) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test('the screens page shows every phone screen uncropped', async ({ page }) => {
  await page.goto('/pantallas/');
  await scrollThrough(page);
  const images = page.locator('main figure img');
  await expect(images).toHaveCount(7);
  const ratios = await images.evaluateAll((nodes) =>
    (nodes as HTMLImageElement[]).map((img) => ({
      rendered: img.clientHeight / img.clientWidth,
      natural: img.naturalHeight / img.naturalWidth,
    })),
  );
  for (const { rendered, natural } of ratios) expect(rendered).toBeCloseTo(natural, 1);
});
