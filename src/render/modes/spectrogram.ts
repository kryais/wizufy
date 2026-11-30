import { infernoLUT } from '../../dsp/colormap';
import { N_MELS } from '../../dsp/mel';
import type { Mode, RenderState } from '../types';

/**
 * Spectrogram — scrolling mel-spectrogram, 40 bands, inferno colormap.
 *
 * Accumulate one pixel column at the right edge; scroll history left.
 * Two ping-pong offscreen canvases swapped each frame (one extra canvas,
 * zero visible blur). No putImageData per frame.
 * Axis ticks at 100 Hz / 1 kHz / 10 kHz.
 */
export class SpectrogramMode implements Mode {
  id = 'spectrogram' as const;
  private a: HTMLCanvasElement;
  private b: HTMLCanvasElement;
  private aCtx: CanvasRenderingContext2D;
  private bCtx: CanvasRenderingContext2D;
  private front: HTMLCanvasElement;
  private useA = true;
  private w = 0;
  private h = 0;
  private column = 0;
  private lut = infernoLUT();

  constructor() {
    this.a = document.createElement('canvas');
    this.b = document.createElement('canvas');
    this.aCtx = this.a.getContext('2d')!;
    this.bCtx = this.b.getContext('2d')!;
    this.front = document.createElement('canvas');
  }

  resize(width: number, height: number): void {
    if (this.w === width && this.h === height) return;
    this.w = width;
    this.h = height;
    for (const c of [this.a, this.b, this.front]) {
      c.width = Math.max(1, width);
      c.height = Math.max(1, height);
    }
  }

  draw(ctx: CanvasRenderingContext2D, state: RenderState, dt: number): void {
    void dt;
    const w = this.w || state.width;
    const h = this.h || state.height;
    if (w === 0 || h === 0) return;
    if (this.a.width !== w || this.a.height !== h) this.resize(w, h);

    const write = this.useA ? this.a : this.b;
    const read = this.useA ? this.b : this.a;
    const writeCtx = this.useA ? this.aCtx : this.bCtx;

    // Scroll history left by 1px into the write canvas.
    writeCtx.drawImage(read, -1, 0);

    // Draw one new column at the right edge.
    const colW = 1;
    const bandH = h / N_MELS;
    for (let m = 0; m < N_MELS; m++) {
      const v = state.mel[m];
      const [r, g, b] = this.lut.rgba(v);
      writeCtx.fillStyle = `rgb(${r},${g},${b})`;
      // Mel band 0 is lowest frequency → bottom of the screen.
      const y = h - (m + 1) * bandH;
      writeCtx.fillRect(w - colW, y, colW, bandH + 1);
    }
    this.column++;
    this.useA = !this.useA;

    // Blit to the visible canvas.
    ctx.drawImage(write, 0, 0);

    // Axis ticks: 100 Hz / 1 kHz / 10 kHz on a log-mel axis.
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '11px -apple-system, sans-serif';
    const ticks: Array<[number, string]> = [
      [100, '100 Hz'],
      [1000, '1 kHz'],
      [10000, '10 kHz'],
    ];
    for (const [freq, label] of ticks) {
      const u = melU(freq);
      const y = h - u * h;
      ctx.fillRect(0, y, 8, 1);
      ctx.fillText(label, 10, y + 4);
    }
  }

  /** Export the current spectrogram as PNG. */
  savePNG(): void {
    const canvas = this.useA ? this.b : this.a;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'wizufy-spectrogram.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
}

function melU(freq: number): number {
  const mel = (f: number): number => 2595 * Math.log10(1 + f / 700);
  const mMin = mel(30);
  const mMax = mel(16000);
  return (mel(freq) - mMin) / (mMax - mMin);
}
