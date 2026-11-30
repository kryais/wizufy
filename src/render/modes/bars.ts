import type { Mode, RenderState } from '../types';

/** Bars — 72 vertical bars, log-spaced, rounded caps, accent gradient. */
export const barsMode: Mode = {
  id: 'bars',
  draw(ctx, state: RenderState, dt) {
    void dt;
    const { width: w, height: h, bars, palette } = state;
    const n = bars.length;
    const gap = 3;
    const bw = (w - gap * (n - 1)) / n;
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, palette.accent);
    grad.addColorStop(1, palette.glow);
    ctx.fillStyle = grad;
    const beatBoost = state.reducedMotion ? 0 : state.beatIntensity * 0.12;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, bars[i] + beatBoost);
      const bh = Math.max(2, v * h * 0.92);
      const x = i * (bw + gap);
      const y = h - bh;
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, [bw / 2, bw / 2, 0, 0]);
      ctx.fill();
    }
  },
};
