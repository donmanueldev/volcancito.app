export const CLIPS = ['hero', 'trazar', 'oraciones', 'nicaragua', 'papas'] as const;
export type ClipId = (typeof CLIPS)[number];
export const CLIP_FORMATS = ['webm', 'mp4', 'webp'] as const;

export const clipFile = (id: ClipId, ext: (typeof CLIP_FORMATS)[number]) => `/clips/${id}.${ext}`;
