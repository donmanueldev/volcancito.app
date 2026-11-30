import { existsSync } from 'node:fs';
import { join } from 'node:path';

const clipDir = join(process.cwd(), 'public/clips');

export const clipFile = (id: string, ext: 'mp4' | 'webm' | 'webp') =>
  existsSync(join(clipDir, `${id}.${ext}`)) ? `/clips/${id}.${ext}` : undefined;
