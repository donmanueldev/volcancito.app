import { expect, test } from '@playwright/test';
import fc from 'fast-check';
import { pages } from '../../src/lib/site';

const MIN_TARGET = 44;

test.skip(
  ({ isMobile, viewport }) => isMobile || viewport?.width !== 1280,
  'runs once, in the desktop project, and sets its own viewport sizes',
);

test('bug 8d91c76: no page scrolls sideways at any width from 320 to 1440 px', async ({ page }) => {
  await fc.assert(
    fc.asyncProperty(
      fc.integer({ min: 320, max: 1440 }),
      fc.constantFrom(...pages.map((p) => p.path)),
      async (width, path) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      },
    ),
    { numRuns: 25 },
  );
});

test('bug 8d91c76: header controls are at least 44 px tall at any width', async ({ page }) => {
  await fc.assert(
    fc.asyncProperty(fc.integer({ min: 320, max: 1440 }), async (width) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      const heights = await page
        .locator('header a:visible, header summary:visible')
        .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().height));
      expect(heights.length).toBeGreaterThan(0);
      for (const height of heights)
        expect(height, `at ${width}px`).toBeGreaterThanOrEqual(MIN_TARGET);
    }),
    { numRuns: 20 },
  );
});

test('invariant: the FAQ structured data mirrors the visible FAQ', async ({ page }) => {
  await page.goto('/');
  const graphs = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? '')));
  const faqPage = graphs.flat().find((item) => item['@type'] === 'FAQPage');
  const visible = await page
    .locator('#preguntas summary > span:not([aria-hidden])')
    .allTextContents();
  expect(visible.length).toBeGreaterThan(0);
  expect(faqPage.mainEntity.map((q: { name: string }) => q.name)).toEqual(visible);
});

test('invariant: with reduced motion, no clip plays', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/');
  for (let y = 0; y < 12; y++) {
    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(150);
  }
  const playing = await page
    .locator('video[data-clip]')
    .evaluateAll((videos) => (videos as HTMLVideoElement[]).filter((v) => !v.paused).length);
  expect(playing).toBe(0);
  await context.close();
});
