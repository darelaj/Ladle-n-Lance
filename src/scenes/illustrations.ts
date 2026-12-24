const FILES = import.meta.glob('../../assets/illustrations/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** Picture for a screen or an event, from assets/illustrations/<id>.png; undefined when there is none. */
export const illustrationUrl = (id: string): string | undefined =>
  FILES[`../../assets/illustrations/${id}.png`];
