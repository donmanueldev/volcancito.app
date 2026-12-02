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
    'Su primera app para leer, con palabras de Nicaragua',
  );
  await expect(
    page
      .locator('section[aria-labelledby="titulo"]')
      .getByText('niñas y niños de 3 a 8 años aprendan a leer'),
  ).toBeVisible();
  const badges = page.getByRole('list', { name: 'Muy pronto en App Store y Google Play' }).first();
  await expect(badges).toBeVisible();
  await expect(badges.getByRole('listitem')).toHaveCount(2);
  await page.getByRole('link', { name: 'Muy pronto' }).click();
  await expect(page).toHaveURL(/#descargar$/);
  await expect(page.getByRole('heading', { name: '¿Jugamos?' })).toBeInViewport();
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

test('clips below the fold wait to load their poster', async ({ page }) => {
  const lazy = await page
    .locator('video[data-clip]')
    .evaluateAll((videos) =>
      (videos as HTMLVideoElement[])
        .filter((video) => video.getBoundingClientRect().top > 2 * innerHeight)
        .map((video) => video.getAttribute('poster')),
    );
  expect(lazy.length).toBeGreaterThan(0);
  for (const poster of lazy) expect(poster).toBeNull();
});

test('every looping clip can be paused and played again', async ({ page }) => {
  const hero = page.locator('section[aria-labelledby="titulo"]');
  const video = hero.locator('video[data-clip]');
  const pause = hero.getByRole('button', { name: 'Pausar video' });
  await expect(pause).toBeVisible();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);

  await pause.click();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
  const play = hero.getByRole('button', { name: 'Reproducir video' });
  await expect(play).toBeVisible();

  await play.click();
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(false);
  await expect(hero.getByRole('button', { name: 'Pausar video' })).toBeVisible();
  expect(await page.locator('button[data-clip-toggle]').count()).toBe(
    await page.locator('video[data-clip]').count(),
  );
});

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('clips stay still and offer a play button', async ({ page }) => {
    const hero = page.locator('section[aria-labelledby="titulo"]');
    await expect(hero.getByRole('button', { name: 'Reproducir video' })).toBeVisible();
    expect(
      await hero.locator('video[data-clip]').evaluate((el: HTMLVideoElement) => el.paused),
    ).toBe(true);
  });
});
