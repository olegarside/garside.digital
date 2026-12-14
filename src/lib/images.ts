import type { ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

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

/** Height for an SVG from public/ at the given width, read from its viewBox (or width/height attributes). */
export function svgHeight(src: string, width: number): number | undefined {
  if (!src.endsWith('.svg')) return undefined;
  try {
    const head = readFileSync(join(process.cwd(), 'public', src), 'utf8').slice(0, 2000);
    const vb = head.match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    const wh = head.match(/<svg[^>]*\swidth="([\d.]+)(?:px)?"[^>]*\sheight="([\d.]+)(?:px)?"/i);
    const [w, h] = (vb ?? wh ?? []).slice(1).map(Number);
    return w && h ? Math.round((width * h) / w) : undefined;
  } catch {
    return undefined;
  }
}
