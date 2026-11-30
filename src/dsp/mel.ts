/**
 * Mel filterbank for the spectrogram mode.
 *
 * mel(f) = 2595 * log10(1 + f/700)
 * Sanity: mel(1000) = 1000.0, mel(8000) = 2840.0
 *
 * The filterbank is built once as a sparse structure and never rebuilt
 * per frame. Per frame we go: dBFS -> power -> mel energy -> dB -> 0..1
 * against a fixed -80 dB floor (never auto-gain).
 */

export const N_MELS = 40;
export const MEL_FMIN = 30;
export const MEL_FMAX = 16000;
export const DB_FLOOR = -80;

export function mel(freq: number): number {
  return 2595 * Math.log10(1 + freq / 700);
}

export function invMel(m: number): number {
  return 700 * (Math.pow(10, m / 2595) - 1);
}

export interface MelFilter {
  start: number;
  center: number;
  end: number;
}

export interface MelFilterbank {
  nMels: number;
  nBins: number;
  filters: MelFilter[];
  /** Dense triangular weights, nMels * nBins. Small (40*1024) so dense is fine. */
  weights: Float32Array;
  binHz: number;
  fmin: number;
  fmax: number;
}

export function buildMelFilterbank(
  nMels: number,
  fmin: number,
  fmax: number,
  nBins: number,
  binHz: number,
): MelFilterbank {
  const mMin = mel(fmin);
  const mMax = mel(fmax);
  const points: number[] = [];
  for (let i = 0; i < nMels + 2; i++) {
    const m = mMin + ((mMax - mMin) * i) / (nMels + 1);
    points.push(invMel(m));
  }
  const filters: MelFilter[] = [];
  const weights = new Float32Array(nMels * nBins);
  for (let m = 0; m < nMels; m++) {
    const f0 = points[m];
    const f1 = points[m + 1];
    const f2 = points[m + 2];
    const b0 = Math.floor(f0 / binHz);
    const b1 = Math.floor(f1 / binHz);
    const b2 = Math.floor(f2 / binHz);
    filters.push({ start: b0, center: b1, end: b2 });
    for (let b = b0; b < b2; b++) {
      if (b < 0 || b >= nBins) continue;
      let w: number;
      if (b < b1) {
        w = b1 === b0 ? 1 : (b - b0) / (b1 - b0);
      } else {
        w = b2 === b1 ? 0 : (b2 - b) / (b2 - b1);
      }
      weights[m * nBins + b] = Math.max(0, Math.min(1, w));
    }
  }
  return { nMels, nBins, filters, weights, binHz, fmin, fmax };
}

/**
 * Convert float frequency data (dBFS per linear bin) into normalised
 * mel energies 0..1. Fixed -80 dB floor, no auto-gain.
 */
export function melEnergies(
  floatBins: Float32Array,
  fb: MelFilterbank,
  out: Float32Array,
): Float32Array {
  const { nMels, nBins, weights } = fb;
  for (let m = 0; m < nMels; m++) {
    let energy = 0;
    const base = m * nBins;
    for (let b = 0; b < nBins; b++) {
      const w = weights[base + b];
      if (w === 0) continue;
      // dBFS -> power (10^(dB/10)); silence is -Infinity, guard it.
      const db = floatBins[b];
      const power = db <= -120 ? 0 : Math.pow(10, db / 10);
      energy += w * power;
    }
    const db = 10 * Math.log10(energy + 1e-10);
    const norm = (db - DB_FLOOR) / (0 - DB_FLOOR);
    out[m] = Math.max(0, Math.min(1, norm));
  }
  return out;
}
