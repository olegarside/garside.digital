import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';

// All raster images from the old /wp-content/uploads/ live in src/assets/img/ under the same year/month path.
// Content refers to them as "/img/<year>/<month>/<file>"; SVGs, Lottie JSON etc. are served from public/ as-is.
const raster = import.meta.glob<{ default: ImageMetadata }>('../assets/img/**/*.{png,jpg,jpeg,webp}', { eager: true });

export function lookup(src: string): ImageMetadata | undefined {
  const key = '../assets/img/' + src.replace(/^\/img\//, '');
  return raster[key]?.default;
}

/** URL for a CSS background: rasters are re-encoded to WebP at a sensible width, SVGs pass through. */
export async function bgUrl(src: string | null | undefined, width = 1920): Promise<string | undefined> {
  if (!src) return undefined;
  const meta = lookup(src);
  if (!meta) return src;
  const img = await getImage({ src: meta, width: Math.min(width, meta.width), format: 'webp', quality: 78 });
  return img.src;
}
