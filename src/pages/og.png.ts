import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { HORIZONTAL_WIDTH, LOGO_COLORS, LOGO_HEIGHT, TAGLINE, logoSvg } from '../lib/logo';

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_W = 900;
const LOGO_H = Math.round((LOGO_W * LOGO_HEIGHT) / HORIZONTAL_WIDTH);

const LOGO_TOP = Math.round((HEIGHT - LOGO_H - 90) / 2);
const TAGLINE_X = Math.round((WIDTH - TAGLINE.width) / 2);
const TAGLINE_BASELINE = LOGO_TOP + LOGO_H + 72;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs><pattern id="d" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="2" fill="#E9DCC6"/></pattern></defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${LOGO_COLORS.paper}"/><rect width="${WIDTH}" height="${HEIGHT}" fill="url(#d)"/>
  ${logoSvg('horizontal', `x="${(WIDTH - LOGO_W) / 2}" y="${LOGO_TOP}" width="${LOGO_W}" height="${LOGO_H}"`)}
  <path transform="translate(${TAGLINE_X} ${TAGLINE_BASELINE})" d="${TAGLINE.path}" fill="${LOGO_COLORS.ink}"/>
</svg>`;

export const GET: APIRoute = async () => {
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
