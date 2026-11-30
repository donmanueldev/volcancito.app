import { robots } from '../pages/robots.txt';
import { faq } from './content';
import { llmsFullTxt, llmsTxt } from './llms';

describe('llms.txt', () => {
  it('starts with the name and a one-line summary', () => {
    const lines = llmsTxt().split('\n');
    expect(lines[0]).toBe('# Volcancito');
    expect(lines[2]).toMatch(/^> App gratis para niñas y niños de 3 a 8 años/);
  });

  it('dates every build so a cached copy is never reused', () => {
    expect(llmsTxt('2026-11-30').split('\n')[4]).toBe('Actualizado: 2026-11-30');
    expect(llmsFullTxt('2026-11-30')).toContain('Actualizado: 2026-11-30');
    expect(llmsTxt('2026-11-30')).not.toBe(llmsTxt('2026-12-01'));
  });

  it('links absolute URLs and points to the full version', () => {
    const text = llmsTxt();
    expect(text).toContain('(https://volcancito.momotombo.dev/privacidad/)');
    expect(text).toContain('https://volcancito.momotombo.dev/llms-full.txt');
  });

  it('includes every FAQ answer in the full version', () => {
    const text = llmsFullTxt();
    for (const item of faq) {
      expect(text).toContain(`### ${item.q}`);
      expect(text).toContain(item.a);
    }
  });
});

describe('robots.txt', () => {
  it('allows every crawler and names the AI search bots', () => {
    const text = robots();
    expect(text).not.toMatch(/Disallow/);
    for (const bot of [
      'GPTBot',
      'OAI-SearchBot',
      'ClaudeBot',
      'PerplexityBot',
      'Google-Extended',
    ]) {
      expect(text).toContain(`User-agent: ${bot}\nAllow: /`);
    }
    expect(text).toContain('Sitemap: https://volcancito.momotombo.dev/sitemap.xml');
  });
});
