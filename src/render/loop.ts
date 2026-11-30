import { BandEnvelopes, computeBandBounds, effectiveFmax, bassEnergy, N_BARS } from '../dsp/bands';
import { buildMelFilterbank, melEnergies, N_MELS, MEL_FMIN } from '../dsp/mel';
import type { AnalyserSource } from '../audio/analyser';
import { BeatDetector } from '../audio/beat';
import type { Palette } from '../ui/palette';
import { defaultPalette } from '../ui/palette';
import type { Mode, ModeId, RenderState } from './types';
import { barsMode } from './modes/bars';
import { radialMode } from './modes/radial';
import { ribbonMode } from './modes/ribbon';
import { idleMode, idleBars } from './modes/idle';
import { SpectrogramMode } from './modes/spectrogram';
import type { BloomCanvases } from './bloom';
import { resizeBloom } from './bloom';

/**
 * One requestAnimationFrame loop. Read the analyser once per frame and
 * pass buffers down. Mode switching crossfades over ~300 ms.
 * Idle crossfades into real audio over 400 ms on first play.
 */
export class RenderLoop {
  private raf = 0;
  private last = 0;
  private time = 0;
  private envelopes = new BandEnvelopes(N_BARS);
  private beat = new BeatDetector();
  private bounds: ReturnType<typeof computeBandBounds> = [];
  private melFb: ReturnType<typeof buildMelFilterbank> | null = null;
  private melOut = new Float32Array(N_MELS);
  private modes: Map<ModeId, Mode>;
  private spectrogram: SpectrogramMode;
  private current: ModeId;
  private prev: ModeId | null = null;
  private crossfade = 1;
  private audioBlend = 0; // 0 = idle synthetic, 1 = real audio
  palette: Palette = defaultPalette();
  reducedMotion = false;
  onBeat: ((intensity: number) => void) | null = null;
  frameTimes: number[] = [];

  constructor(
    private bloom: BloomCanvases,
    private analyserSource: () => AnalyserSource | null,
    private getSampleRate: () => number,
    initialMode: ModeId,
  ) {
    this.spectrogram = new SpectrogramMode();
    this.modes = new Map<ModeId, Mode>([
      ['bars', barsMode],
      ['radial', radialMode],
      ['ribbon', ribbonMode],
      ['spectrogram', this.spectrogram],
      ['idle', idleMode],
    ]);
    this.current = initialMode;
    this.rebuildBands();
  }

  get mode(): ModeId {
    return this.current;
  }

  setMode(id: ModeId): void {
    if (id === this.current) return;
    this.prev = this.current;
    this.current = id;
    this.crossfade = 0;
  }

  private rebuildBands(): void {
    const sr = this.getSampleRate();
    const binHz = sr / 2048;
    const fmax = effectiveFmax(sr);
    this.bounds = computeBandBounds(N_BARS, 30, fmax, binHz, 1024);
    this.melFb = buildMelFilterbank(N_MELS, MEL_FMIN, fmax, 1024, binHz);
  }

  start(): void {
    this.last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.frame(now, dt);
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
  }

  private frame(now: number, dt: number): void {
    const t0 = performance.now();
    this.time += dt;
    const { width: w, height: h } = this.bloom;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    resizeBloom(this.bloom, window.innerWidth, window.innerHeight, dpr);

    const src = this.analyserSource();
    let bars: Float32Array;
    let mel: Float32Array = this.melOut;
    let beatIntensity = 0;
    let isBeat = false;

    if (src) {
      const { freq, float } = src.getBuffers();
      // Rebuild if sample rate changed (e.g. context created after loop start).
      if (this.bounds.length === 0) this.rebuildBands();
      bars = this.envelopes.update(freq, this.bounds, dt);
      const binHz = this.getSampleRate() / 2048;
      const bass = bassEnergy(freq, binHz);
      const res = this.beat.update(bass, now / 1000);
      beatIntensity = res.intensity;
      isBeat = res.isBeat;
      if (this.melFb) melEnergies(float, this.melFb, this.melOut);
      // Crossfade idle → real audio over 400 ms.
      this.audioBlend = Math.min(1, this.audioBlend + dt / 0.4);
      const idle = idleBars(N_BARS, this.time, this.reducedMotion);
      if (this.audioBlend < 1) {
        const blended = new Float32Array(N_BARS);
        for (let i = 0; i < N_BARS; i++) {
          blended[i] = idle[i] * (1 - this.audioBlend) + bars[i] * this.audioBlend;
        }
        bars = blended;
      }
    } else {
      bars = idleBars(N_BARS, this.time, this.reducedMotion);
      this.audioBlend = 0;
    }

    if (isBeat && this.onBeat) this.onBeat(beatIntensity);

    const state: RenderState = {
      bars,
      mel,
      beatIntensity,
      isBeat,
      time: this.time,
      width: w,
      height: h,
      palette: this.palette,
      reducedMotion: this.reducedMotion,
      alpha: 1,
    };

    // Crossfade between modes over ~300 ms.
    if (this.prev && this.crossfade < 1) {
      this.crossfade = Math.min(1, this.crossfade + dt / 0.3);
      const prevMode = this.modes.get(this.prev)!;
      const curMode = this.modes.get(this.current)!;
      this.drawMode(this.bloom.frontCtx, prevMode, state, dt, 1 - this.crossfade);
      this.drawMode(this.bloom.frontCtx, curMode, state, dt, this.crossfade);
      if (this.crossfade >= 1) this.prev = null;
    } else {
      const mode = this.modes.get(this.current)!;
      this.drawMode(this.bloom.frontCtx, mode, state, dt, 1);
    }

    // Back layer mirrors the front at half resolution (bloom source).
    this.bloom.backCtx.drawImage(this.bloom.front, 0, 0, this.bloom.back.width, this.bloom.back.height);

    const cost = performance.now() - t0;
    this.frameTimes.push(cost);
    if (this.frameTimes.length > 600) this.frameTimes.shift();
  }

  private drawMode(ctx: CanvasRenderingContext2D, mode: Mode, state: RenderState, dt: number, alpha: number): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.clearRect(0, 0, state.width, state.height);
    mode.draw(ctx, state, dt);
    ctx.restore();
  }

  savePNG(): void {
    this.spectrogram.savePNG();
  }

  /** p95 frame cost over recent frames (ms). */
  p95FrameMs(): number {
    if (this.frameTimes.length === 0) return 0;
    const sorted = [...this.frameTimes].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length * 0.95)] ?? 0;
  }
}
