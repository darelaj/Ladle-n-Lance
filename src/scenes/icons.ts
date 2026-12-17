// Pixel-art icons from assets/icons/<id>.png (Style B), with graceful fallback when an ID is not yet drawn.
const FILES = import.meta.glob('../../assets/icons/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export const iconUrl = (id: string): string | undefined => FILES[`../../assets/icons/${id}.png`];

/** Creates a crisp pixelated <img> for `id`, or null if no PNG exists yet. */
export function iconImg(id: string, size = 24, alt = ''): HTMLImageElement | null {
  const src = iconUrl(id);
  if (!src) return null;
  const img = document.createElement('img');
  img.src = src;
  img.alt = alt;
  img.width = size;
  img.height = size;
  img.className = 'px-ico';
  return img;
}
