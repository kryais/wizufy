import { describe, expect, it } from 'vitest';
import {
  computeBandBounds,
  effectiveFmax,
  frequencyToU,
  rmsBandValue,
  BandEnvelopes,
  bassEnergy,
} from '../src/dsp/bands';

const FMIN = 30;
const FMAX = 16000;
const N_BARS = 72;

describe('log-frequency mapping (§3.2)', () => {
  it('places test tones at the expected x-positions', () => {
    // 30 Hz–16 kHz log axis. Expected: 60 Hz → 11.0%, 440 Hz → 42.8%,
    // 1 kHz → 55.8%, 6 kHz → 84.4% (±2%).
    const cases: Array<[number, number]> = [
      [60, 0.11],
      [440, 0.428],
      [1000, 0.558],
      [6000, 0.844],
    ];
    for (const [freq, expected] of cases) {
      const u = frequencyToU(freq, FMIN, FMAX);
      expect(u, `${freq} Hz`).toBeCloseTo(expected, 1); // ±~5% at 1 decimal... tighten below
      expect(Math.abs(u - expected)).toBeLessThan(0.02);
    }
  });

  it('contrasts with a linear axis (1 kHz sits far left)', () => {
    // Linear: (1000-30)/(16000-30) ≈ 6.1% — the brief quotes ~4.2% for
    // a 24 kHz Nyquist; either way it is an order of magnitude left of
    // the log position. The point is the contrast, not the last digit.
    const linear = (1000 - FMIN) / (FMAX - FMIN);
    expect(linear).toBeLessThan(0.1);
    expect(frequencyToU(1000, FMIN, FMAX)).toBeGreaterThan(0.5);
  });

  it('caps fmax at Nyquist for low sample rates', () => {
    expect(effectiveFmax(48000)).toBe(16000);
    expect(effectiveFmax(32000)).toBeLessThanOrEqual(16000);
    expect(effectiveFmax(16000)).toBeLessThan(16000);
  });

  it('guards b1 = max(b0+1, ...) at the low end', () => {
    const binHz = 48000 / 2048;
    const bounds = computeBandBounds(N_BARS, FMIN, FMAX, binHz, 1024);
    expect(bounds).toHaveLength(N_BARS);
    for (const { b0, b1 } of bounds) {
      expect(b1).toBeGreaterThan(b0);
      expect(b0).toBeGreaterThanOrEqual(0);
      expect(b1).toBeLessThanOrEqual(1024);
    }
    // Bass bands must be non-empty (no divide-by-zero / blank bass).
    expect(bounds[0].b1).toBeGreaterThan(bounds[0].b0);
  });

  it('computes RMS, not mean or max', () => {
    const bins = new Uint8Array(1024);
    bins[10] = 255;
    bins[11] = 0;
    const rms = rmsBandValue(bins, 10, 12);
    // RMS of [1, 0] = sqrt(0.5) ≈ 0.707, not mean 0.5, not max 1.
    expect(rms).toBeCloseTo(Math.SQRT1_2, 3);
  });

  it('envelopes rise fast and fall slow', () => {
    const env = new BandEnvelopes(2);
    const bins = new Uint8Array(1024).fill(255);
    const bounds = [
      { b0: 0, b1: 10 },
      { b0: 10, b1: 20 },
    ];
    env.update(bins, bounds, 1 / 60);
    const afterAttack = env.values[0];
    expect(afterAttack).toBeGreaterThan(0.3); // fast rise
    bins.fill(0);
    env.update(bins, bounds, 1 / 60);
    const afterRelease = env.values[0];
    // Slow fall: most of the value remains after one frame of silence.
    expect(afterRelease).toBeGreaterThan(afterAttack * 0.8);
    expect(afterRelease).toBeLessThan(afterAttack);
  });

  it('bass energy covers 30–150 Hz', () => {
    const binHz = 48000 / 2048;
    const bins = new Uint8Array(1024);
    bins[Math.floor(100 / binHz)] = 255;
    expect(bassEnergy(bins, binHz)).toBeGreaterThan(0.5);
    bins.fill(0);
    bins[Math.floor(5000 / binHz)] = 255;
    expect(bassEnergy(bins, binHz)).toBe(0);
  });
});
