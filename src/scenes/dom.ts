// Small helpers for the HTML layer that sits over the canvas (menus and the combat HUD).
import type Phaser from 'phaser';
import { isMuted, playSfx, toggleMute } from './audio';

export type Child = Node | string | null | false | undefined;
type Attrs = { class?: string; title?: string; onClick?: () => void; disabled?: boolean };

export function el(tag: string, attrs: Attrs = {}, ...children: Child[]): HTMLElement {
  const node = document.createElement(tag);
  if (attrs.class) node.className = attrs.class;
  if (attrs.title) node.title = attrs.title;
  if (attrs.onClick) node.addEventListener('click', attrs.onClick);
  if (attrs.disabled) node.setAttribute('disabled', '');
  node.append(...children.filter((c): c is Node | string => !!c || c === ''));
  return node;
}

export const button = (label: string, onClick: () => void, opts: { class?: string; disabled?: boolean; title?: string } = {}) =>
  el('button', { ...opts, class: `btn ${opts.class ?? ''}`, onClick }, label);

/** A framed window, optionally with a heading. */
export const panel = (cls: string, heading: string | null, ...children: Child[]) =>
  el('section', { class: `window ${cls}` }, heading ? el('h2', {}, heading) : null, ...children);

export function meter(value: number, max: number, side: 'party' | 'enemy') {
  const fill = el('div', { class: `fill ${side}` });
  fill.style.width = `${Math.max(0, Math.min(1, value / max)) * 100}%`;
  return el('div', { class: 'meter' }, fill);
}

/** The scene's own HTML layer; it goes away when the scene stops. */
export function mount(scene: Phaser.Scene, cls: string): HTMLElement {
  const root = el('div', { class: cls });
  document.getElementById('ui')!.append(root);
  scene.events.once('shutdown', () => root.remove());
  return root;
}

/** A progress window while the scene loads; call the result in `create` to close it. */
export function showLoading(scene: Phaser.Scene): () => void {
  const root = mount(scene, 'loading');
  const show = (done: number) => root.replaceChildren(panel('', 'Loading', meter(done, 1, 'party')));
  show(0);
  scene.load.on('progress', show);
  return () => {
    scene.load.off('progress', show);
    root.remove();
  };
}

/** Corner controls for every screen (sound mute + fullscreen). The whole page goes fullscreen so the HTML layer comes along. */
export function addFullscreenButton() {
  const bar = el('div', { class: 'top-controls' });
  const label = () => (isMuted() ? 'Sound: Off' : 'Sound: On');
  const soundBtn = button(label(), () => {
    toggleMute();
    soundBtn.textContent = label();
    if (!isMuted()) playSfx('click');
  }, { class: 'corner-btn' });
  bar.append(soundBtn);
  if (document.fullscreenEnabled) {
    const toggle = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
    bar.append(button('Fullscreen', toggle, { class: 'corner-btn' }));
  }
  document.body.append(bar);
}
