import type { Mode, RenderState } from '../types';

/** Radial — bars wrapped around a circle, mirrored, rotation tied to bass. */
export const radialMode: Mode = {
  id: 'radial',
  draw(ctx, state: RenderState, dt) {
    const { width: w, height: h, bars, palette } = state;
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.22;
    const n = bars.length;
    const bass = Math.min(1, (bars[0] + bars[1] + bars[2]) / 3);
    const speed = state.reducedMotion ? 0.05 : 0.15 + bass * 0.9;
    const rot = state.time * speed;
    const grad = ctx.createRadialGradient(cx, cy, baseR, cx, cy, baseR + Math.min(w, h) * 0.4);
    grad.addColorStop(0, palette.accent);
    grad.addColorStop(1, palette.glow);
    ctx.fillStyle = grad;
    ctx.strokeStyle = grad;
    void dt;
    for (let i = 0; i < n; i++) {
      const v = bars[i];
      const a = rot + (i / n) * Math.PI * 2;
      const len = 6 + v * Math.min(w, h) * 0.32;
      const x0 = cx + Math.cos(a) * baseR;
      const y0 = cy + Math.sin(a) * baseR;
      const x1 = cx + Math.cos(a) * (baseR + len);
      const y1 = cy + Math.sin(a) * (baseR + len);
      ctx.lineWidth = Math.max(2, (Math.PI * 2 * baseR) / n * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      // Mirror inward.
      const x2 = cx + Math.cos(a) * (baseR - len * 0.5);
      const y2 = cy + Math.sin(a) * (baseR - len * 0.5);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  },
};
