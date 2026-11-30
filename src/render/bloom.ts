/**
 * Bloom (§3.6): two stacked canvases, one container.
 * Back layer at half resolution with CSS blur(24px) saturate(1.4);
 * front layer crisp at full resolution; container mix-blend-mode: screen.
 * CSS filter on a DOM element (not ctx.filter) — Safari-safe (G4).
 */

export interface BloomCanvases {
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  backCtx: CanvasRenderingContext2D;
  frontCtx: CanvasRenderingContext2D;
  width: number;
  height: number;
}

export function setupBloom(back: HTMLCanvasElement, front: HTMLCanvasElement): BloomCanvases {
  const backCtx = back.getContext('2d')!;
  const frontCtx = front.getContext('2d')!;
  const bloom: BloomCanvases = {
    back,
    front,
    backCtx,
    frontCtx,
    width: 0,
    height: 0,
  };
  return bloom;
}

export function resizeBloom(bloom: BloomCanvases, cssW: number, cssH: number, dpr: number): void {
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (bloom.width === w && bloom.height === h) return;
  bloom.width = w;
  bloom.height = h;
  bloom.front.width = w;
  bloom.front.height = h;
  bloom.back.width = Math.max(1, Math.round(w / 2));
  bloom.back.height = Math.max(1, Math.round(h / 2));
}
