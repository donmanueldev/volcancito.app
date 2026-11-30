import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  LATIN_UNICODES,
  normalizeArt,
  normalizeShape,
  parsePalette,
  parseTheme,
  tokensCss,
} from './sync-app.mjs';

const identifier = fc.stringMatching(/^[a-z][a-zA-Z0-9]{0,9}$/);
const hex = fc
  .array(fc.constantFrom(...'0123456789ABCDEF'), { minLength: 6, maxLength: 6 })
  .map((digits) => `#${digits.join('')}`);
const colorMap = fc.dictionary(identifier, hex, { minKeys: 1, maxKeys: 8 });

const themeArb = colorMap.chain((colors) =>
  fc.record({
    colors: fc.constant(colors),
    moduleColor: fc.dictionary(identifier, fc.constantFrom(...Object.keys(colors)), {
      minKeys: 1,
      maxKeys: 5,
    }),
    radius: fc.dictionary(identifier, fc.nat({ max: 999 }), { minKeys: 1, maxKeys: 5 }),
    border: fc.nat({ max: 9 }),
  }),
);

const decoy = fc.record({
  name: fc.constantFrom('colorsDark', 'moduleColorLegacy', 'radiusOld', 'borderless'),
  body: colorMap,
});

function themeSource({ colors, moduleColor, radius, border }, decoys = []) {
  const lines = (entries) => entries.map(([k, v]) => `  ${k}: ${v},`).join('\n');
  return [
    ...decoys.map(
      ({ name, body }) =>
        `export const ${name} = {\n${lines(Object.entries(body).map(([k, v]) => [k, `"${v}"`]))}\n};`,
    ),
    `export const colors = {\n${lines(Object.entries(colors).map(([k, v]) => [k, `"${v}"`]))}\n} as const;`,
    `export const moduleColor: Record<ModuleId, string> = {\n${lines(
      Object.entries(moduleColor).map(([k, v]) => [k, `colors.${v}`]),
    )}\n};`,
    `export const border = ${border};`,
    `export const radius = {\n${lines(Object.entries(radius))}\n} as const;`,
  ].join('\n\n');
}

const expected = ({ colors, moduleColor, radius, border }) => ({
  colors,
  moduleColor: Object.fromEntries(Object.entries(moduleColor).map(([k, v]) => [k, colors[v]])),
  radius,
  border,
});

describe('invariant: parseTheme reads back any theme the app can declare', () => {
  it('round-trips colors, module colors, radius and border', () => {
    fc.assert(
      fc.property(themeArb, (theme) => {
        expect(parseTheme(themeSource(theme))).toEqual(expected(theme));
      }),
    );
  });

  it('is not fooled by other constants whose names start the same way', () => {
    fc.assert(
      fc.property(themeArb, fc.array(decoy, { minLength: 1, maxLength: 3 }), (theme, decoys) => {
        expect(parseTheme(themeSource(theme, decoys))).toEqual(expected(theme));
      }),
    );
  });

  it('tokensCss emits one variable per token', () => {
    fc.assert(
      fc.property(themeArb, (theme) => {
        const parsed = parseTheme(themeSource(theme));
        const css = tokensCss(parsed);
        const vars = css.match(/^ {2}--[\w-]+: [^;]+;$/gm) ?? [];
        const count =
          Object.keys(parsed.colors).length +
          Object.keys(parsed.moduleColor).length +
          Object.keys(parsed.radius).length +
          1;
        expect(vars).toHaveLength(count);
      }),
    );
  });
});

describe('invariant: parsePalette resolves every color reference', () => {
  it('maps literals to themselves and references to the theme color', () => {
    fc.assert(
      fc.property(colorMap, colorMap, (colors, literals) => {
        const refs = Object.keys(colors);
        const entries = [
          ...Object.entries(literals).map(([k, v]) => [`lit${k}`, `"${v}"`, v]),
          ...refs.map((k) => [`ref${k}`, `colors.${k}`, colors[k]]),
        ];
        const source = `const PALETTE: Record<string, string> = {\n${entries
          .map(([k, v]) => `  ${k}: ${v},`)
          .join('\n')}\n};`;
        expect(parsePalette(source, colors)).toEqual(
          Object.fromEntries(entries.map(([k, , value]) => [k, value])),
        );
      }),
    );
  });
});

const coord = fc.integer({ min: -100, max: 200 });
const fill = fc.constantFrom('none', 'ink', 'sky', '#ABCDEF');
const stroke = fc.option(fc.nat({ max: 8 }), { nil: undefined });
const tupleArb = fc.oneof(
  fc.tuple(fc.constant('c'), coord, coord, coord, fill, stroke),
  fc.tuple(fc.constant('o'), coord, coord, coord, coord, fill, stroke),
  fc.tuple(fc.constant('r'), coord, coord, coord, coord, coord, fill, stroke),
  fc.tuple(fc.constant('p'), fc.constant('M0 0 L10 10'), fill, stroke),
);
const KIND = { c: 'circle', o: 'oval', r: 'rect', p: 'path' };

describe('invariant: normalizeShape keeps every field and defaults the stroke to 3', () => {
  it('holds for every shape kind', () => {
    fc.assert(
      fc.property(tupleArb, (tuple) => {
        const trimmed = tuple.at(-1) === undefined ? tuple.slice(0, -1) : tuple;
        const shape = normalizeShape(trimmed);
        expect(Object.values(shape)).toEqual([
          KIND[tuple[0]],
          ...tuple.slice(1, -1),
          tuple.at(-1) ?? 3,
        ]);
      }),
    );
  });

  it('normalizeArt keeps every drawing id and shape count', () => {
    fc.assert(
      fc.property(fc.dictionary(identifier, fc.array(tupleArb, { maxLength: 6 })), (art) => {
        const normalized = normalizeArt(art);
        expect(Object.keys(normalized)).toEqual(Object.keys(art));
        for (const id of Object.keys(art)) expect(normalized[id]).toHaveLength(art[id].length);
      }),
    );
  });
});

function unicodeRanges(spec) {
  return spec.split(',').map((part) => {
    const [from, to = from] = part.replace(/U\+/g, '').split('-');
    return [parseInt(from, 16), parseInt(to, 16)];
  });
}

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'assets' ? [] : sourceFiles(path);
    return /\.(astro|ts|json|css)$/.test(name) && !name.includes('.test.') ? [path] : [];
  });
}

describe('invariant: the font subset covers every character the site can render', () => {
  const ranges = unicodeRanges(LATIN_UNICODES);
  const covered = (code) => ranges.some(([from, to]) => code >= from && code <= to);

  it('every character in src is inside the WOFF2 subset', () => {
    const missing = new Set();
    for (const file of sourceFiles(join(process.cwd(), 'src'))) {
      for (const char of readFileSync(file, 'utf8')) {
        if (!covered(char.codePointAt(0)))
          missing.add(`${char} U+${char.codePointAt(0).toString(16)} in ${file}`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});
