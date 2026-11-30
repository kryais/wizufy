/**
 * Log-frequency band mapping + per-bar envelopes.
 *
 * The 1024 analyser bins are linear: the first 43 cover everything below
 * 1 kHz. Drawing them raw crams all the music into the left 5% of the
 * screen. We map to a log axis with RMS per band (not mean, not max).
 */

export const FMIN = 30;
export const FMAX = 16000;
export const N_BARS = 72;
export const FFT_SIZE = 2048;
export const N_BINS = FFT_SIZE / 2;

export const ATTACK = 0.45;
export const RELEASE = 0.08;

export interface BandBounds {
  b0: number;
  b1: number;
}

export function effectiveFmax(sampleRate: number): number {
  const nyquist = sampleRate / 2;
  return Math.min(FMAX, nyquist * 0.95);
}

/** Geometric band edges: f(u) = fmin * (fmax/fmin)^u */
export function bandEdge(u: number, fmin: number, fmax: number): number {
  return fmin * Math.pow(fmax / fmin, u);
}

/** Position (0..1) of a frequency on the log axis. */
export function frequencyToU(freq: number, fmin = FMIN, fmax = FMAX): number {
  const f = Math.max(fmin, Math.min(fmax, freq));
  return Math.log(f / fmin) / Math.log(fmax / fmin);
}

/**
 * Precompute band bounds. Recompute only on resize or sample-rate change.
 * The b1 = max(b0+1, ...) guard matters: at the low end several bands
 * fall inside a single bin.
 */
export function computeBandBounds(
  nBars: number,
  fmin: number,
  fmax: number,
  binHz: number,
  nBins: number,
): BandBounds[] {
  const out: BandBounds[] = [];
  for (let i = 0; i < nBars; i++) {
    const u0 = i / (nBars - 1);
    const u1 = (i + 1) / (nBars - 1);
    const f0 = bandEdge(u0, fmin, fmax);
    const f1 = bandEdge(u1, fmin, fmax);
    let b0 = Math.floor(f0 / binHz);
    let b1 = Math.floor(f1 / binHz);
    b0 = Math.max(0, Math.min(nBins - 1, b0));
    b1 = Math.max(b0 + 1, Math.min(nBins, b1));
    out.push({ b0, b1 });
  }
  return out;
}

/** RMS of bins[b0..b1) normalised to 0..1. */
export function rmsBandValue(bins: Uint8Array, b0: number, b1: number): number {
  let sum = 0;
  const n = Math.max(1, b1 - b0);
  for (let i = b0; i < b1; i++) {
    const v = bins[i] / 255;
    sum += v * v;
  }
  return Math.sqrt(sum / n);
}

/** Frame-rate independent smoothing factor: k = 1 - pow(1 - RATE, dt*60) */
export function smoothK(rate: number, dt: number): number {
  return 1 - Math.pow(1 - rate, dt * 60);
}

/**
 * Per-bar envelope follower: fast rise, slow fall.
 * v += (target - v) * (target > v ? ATTACK : RELEASE)
 */
export class BandEnvelopes {
  readonly values: Float32Array;

  constructor(readonly nBars: number = N_BARS) {
    this.values = new Float32Array(nBars);
  }

  update(bins: Uint8Array, bounds: BandBounds[], dt: number): Float32Array {
    const ka = smoothK(ATTACK, dt);
    const kr = smoothK(RELEASE, dt);
    for (let i = 0; i < this.nBars; i++) {
      const { b0, b1 } = bounds[i];
      const target = rmsBandValue(bins, b0, b1);
      const v = this.values[i];
      this.values[i] = v + (target - v) * (target > v ? ka : kr);
    }
    return this.values;
  }

  updateFromTargets(targets: Float32Array, dt: number): Float32Array {
    const ka = smoothK(ATTACK, dt);
    const kr = smoothK(RELEASE, dt);
    for (let i = 0; i < this.nBars; i++) {
      const target = targets[i];
      const v = this.values[i];
      this.values[i] = v + (target - v) * (target > v ? ka : kr);
    }
    return this.values;
  }

  reset(): void {
    this.values.fill(0);
  }
}

/** Bass energy scalar for beat detection: sum of bins covering 30–150 Hz. */
export function bassEnergy(bins: Uint8Array, binHz: number): number {
  const b0 = Math.max(0, Math.floor(30 / binHz));
  const b1 = Math.min(bins.length, Math.max(b0 + 1, Math.ceil(150 / binHz)));
  let sum = 0;
  for (let i = b0; i < b1; i++) sum += bins[i] / 255;
  return sum;
}
