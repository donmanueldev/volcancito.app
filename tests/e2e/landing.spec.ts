import assert from 'node:assert/strict';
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
  await expect(phones).toHaveCount(5);
  const posters = await page
    .locator('video[data-clip]')
    .evaluateAll((videos) => (videos as HTMLVideoElement[]).map((video) => video.poster));
  for (const poster of posters) expect(poster).not.toBe('');
});

test('the hero and parent previews fit within the viewport', async ({ page }) => {
  const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  for (const selector of ['section[aria-labelledby="titulo"] video', '#papas video']) {
    const preview = page.locator(selector);
    await expect(preview).toBeVisible();
    const rect = await preview.boundingBox();
    assert(rect, `No bounding box for ${selector}`);
    expect(rect.width).toBeGreaterThan(90);
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.x + rect.width).toBeLessThanOrEqual(viewportWidth);
  }
});

test('tablet storefront badges and primer tiles align', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'tablet', 'checks the tablet layout');

  const hero = page.locator('section[aria-labelledby="titulo"]');
  const badges = hero.getByRole('listitem');
  const tiles = page.locator('#nicaragua > *');

  for (const width of [768, 834]) {
    await page.setViewportSize({ width, height: 1024 });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });

    const badgeRows = await badges.evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().top),
    );
    expect(badgeRows).toHaveLength(2);
    expect(badgeRows[0]).toEqual(badgeRows[1]);

    const tileEdges = await tiles.evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect().bottom),
    );
    expect(tileEdges.slice(0, 3)).toEqual(Array(3).fill(tileEdges[0]));
    expect(tileEdges[3]).toBeGreaterThan(tileEdges[0]);
  }
});

test('the hero bird animates for visitors who allow motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const tail = page.locator('[data-bird-tail]');
  await expect(tail).toHaveCSS('animation-iteration-count', '2');
  await expect(tail.locator('rect')).toHaveCSS('stroke', 'rgb(24, 45, 69)');
  const dictionaryBird = page.locator('#palabras figure').filter({ hasText: 'Guardabarranco' });
  await expect(dictionaryBird.locator('rect').first()).toHaveCSS('stroke', 'rgb(24, 45, 69)');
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

test('pictures and parent features appear', async ({ page }) => {
  await scrollThrough(page);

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
  const primer = page.locator('#palabras');
  await expect(primer.getByRole('heading', { name: 'De la a a Nicaragua' })).toBeVisible();
  await expect(primer.locator('figure')).toHaveCount(7);
  for (const label of ['Letra ñ', 'Número tres', 'Sílaba ma']) {
    await expect(primer.getByText(label, { exact: true })).toBeAttached();
  }
});

test('the footer links work', async ({ page, request }) => {
  const footer = page.locator('footer');
  const studioCredit = { name: 'Hecho en Nicaragua por Momotombo Devs' };
  await expect(footer.getByRole('link', studioCredit)).toBeVisible();
  await expect(page.getByRole('link', studioCredit)).toHaveCount(1);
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

test('the hero gameplay loop can be paused and played again', async ({ page }) => {
  const hero = page.locator('section[aria-labelledby="titulo"]');
  const video = hero.locator('video[data-clip]');
  await expect(video.locator('source[type="video/mp4"]')).toHaveAttribute('src', '/clips/hero.mp4');
  await video.scrollIntoViewIfNeeded();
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

  test('the hero bird and clip stay still, and the clip offers a play button', async ({ page }) => {
    const hero = page.locator('section[aria-labelledby="titulo"]');
    await expect(hero.locator('[data-bird-tail]')).toHaveCSS('animation-name', 'none');
    await expect(hero.getByRole('button', { name: 'Reproducir video' })).toBeVisible();
    expect(
      await hero.locator('video[data-clip]').evaluate((el: HTMLVideoElement) => el.paused),
    ).toBe(true);
  });
});
