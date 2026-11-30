import type { Mode, RenderState } from '../types';

/**
 * Idle — slow ambient motion from a synthetic signal, not the analyser.
 * The landing state: beautiful and alive before anyone presses play.
 * A slow sum of sines drives the same bar values the other modes read.
 */
export function idleBars(n: number, time: number, reducedMotion: boolean): Float32Array {
  const out = new Float32Array(n);
  const amp = reducedMotion ? 0.35 : 1;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const v =
      0.45 +
      0.28 * Math.sin(time * 0.7 + u * 6.0) +
      0.18 * Math.sin(time * 1.3 + u * 11.0) +
      0.1 * Math.sin(time * 2.1 + u * 3.0);
    out[i] = Math.max(0.04, Math.min(1, (v - 0.1) * amp));
  }
  return out;
}

export const idleMode: Mode = {
  id: 'idle',
  draw(ctx, state: RenderState, dt) {
    void dt;
    const { width: w, height: h, palette } = state;
    const bars = idleBars(state.bars.length, state.time, state.reducedMotion);
    const n = bars.length;
    const gap = 3;
    const bw = (w - gap * (n - 1)) / n;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, palette.accent);
    grad.addColorStop(1, palette.glow);
    ctx.fillStyle = grad;
    for (let i = 0; i < n; i++) {
      const bh = Math.max(2, bars[i] * h * 0.92);
      const x = i * (bw + gap);
      ctx.beginPath();
      ctx.roundRect(x, h - bh, bw, bh, [bw / 2, bw / 2, 0, 0]);
      ctx.fill();
    }
  },
};
