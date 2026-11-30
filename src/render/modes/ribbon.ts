import type { Mode, RenderState } from '../types';

/** Ribbon — one continuous stroked path through bar heights, thick, glowing. */
export const ribbonMode: Mode = {
  id: 'ribbon',
  draw(ctx, state: RenderState, dt) {
    void dt;
    const { width: w, height: h, bars, palette } = state;
    const n = bars.length;
    const mid = h * 0.55;
    const amp = h * 0.38;
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = mid - bars[i] * amp;
      pts.push([x, y]);
    }
    // Catmull-Rom resample for smoothness.
    const smooth: Array<[number, number]> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let j = 0; j < 4; j++) {
        const t = j / 4;
        const t2 = t * t;
        const t3 = t2 * t;
        const x =
          0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y =
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        smooth.push([x, y]);
      }
    }
    smooth.push(pts[pts.length - 1]);

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 10;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(smooth[0][0], smooth[0][1]);
    for (let i = 1; i < smooth.length; i++) ctx.lineTo(smooth[i][0], smooth[i][1]);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 3;
    ctx.stroke();
  },
};
