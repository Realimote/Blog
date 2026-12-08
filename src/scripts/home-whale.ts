import { WHALE_ARTWORK } from './vendor/deepseek-whale/artwork';
import { attachPixelWhale, type PixelWhaleHandle, type WhaleFill } from './vendor/deepseek-whale/renderer';
import atlasUrl from './vendor/deepseek-whale/breach-atlas.webp?url';

const IGNORE = [
  'a, button, input, textarea, select, label, summary, nav, dialog, [contenteditable]',
  '[role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-whale-ignore]',
].join(', ');

export const PHRASES = WHALE_ARTWORK.phrases;

interface Options {
  canvas?: HTMLCanvasElement;
  mode?: WhaleFill;
}

export default function attachHomeWhale(options: Options = {}): () => void {
  const canvas = options.canvas ?? document.querySelector<HTMLCanvasElement>('[data-home-whale]');
  if (!canvas) return () => {};

  const listeners = new AbortController();
  const { signal } = listeners;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const debug = new URLSearchParams(location.search).get('whale');
  const mode = options.mode ?? (debug === 'pixels' || debug === 'code' ? debug : undefined);
  let player: PixelWhaleHandle | undefined;
  let pointer: { x: number; y: number; selected: boolean } | undefined;

  const hasSelection = () => document.getSelection()?.isCollapsed === false;
  const rememberPointer = (event: PointerEvent) => {
    if (!event.isPrimary) return;
    pointer = { x: event.clientX, y: event.clientY, selected: hasSelection() };
  };
  const dispose = () => {
    listeners.abort();
    player?.dispose();
    player = undefined;
  };

  const click = (event: MouseEvent) => {
    const down = pointer;
    pointer = undefined;
    if (document.hidden || motion?.matches || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element) || event.target.closest(IGNORE)) return;
    if (down?.selected || hasSelection() || (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > 10)) return;
    if (!canvas.clientWidth || !canvas.clientHeight) return;

    try {
      player ??= attachPixelWhale(canvas, WHALE_ARTWORK, atlasUrl, mode);
      player.play();
    } catch (error) {
      dispose();
      console.warn('鲸鱼彩蛋无法绘制', error);
    }
  };

  document.addEventListener('pointerdown', rememberPointer, { capture: true, passive: true, signal });
  document.addEventListener('pointercancel', () => { pointer = undefined; }, { signal });
  document.addEventListener('click', click, { signal });
  return dispose;
}
