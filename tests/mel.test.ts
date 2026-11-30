import { describe, expect, it } from 'vitest';
import { mel, invMel, buildMelFilterbank, melEnergies, N_MELS } from '../src/dsp/mel';
import { infernoLUT } from '../src/dsp/colormap';

describe('mel scale (§5)', () => {
  it('satisfies mel(1000) = 1000.0 and mel(8000) = 2840.0', () => {
    expect(mel(1000)).toBeCloseTo(1000.0, 0);
    expect(mel(8000)).toBeCloseTo(2840.0, 0);
  });

  it('round-trips through invMel', () => {
    for (const f of [30, 100, 440, 1000, 8000, 16000]) {
      expect(invMel(mel(f))).toBeCloseTo(f, 0);
    }
  });

  it('builds 40 triangular filters once', () => {
    const fb = buildMelFilterbank(N_MELS, 30, 16000, 1024, 48000 / 2048);
    expect(fb.filters).toHaveLength(40);
    expect(fb.weights).toHaveLength(40 * 1024);
    for (const f of fb.filters) {
      expect(f.end).toBeGreaterThan(f.start);
    }
  });

  it('normalises against a fixed -80 dB floor (no auto-gain)', () => {
    const fb = buildMelFilterbank(N_MELS, 30, 16000, 1024, 48000 / 2048);
    const silence = new Float32Array(1024).fill(-Infinity);
    const out = new Float32Array(N_MELS);
    melEnergies(silence, fb, out);
    for (const v of out) expect(v).toBeCloseTo(0, 2);

    // Full-scale tone in one band lights that band, not everything.
    const loud = new Float32Array(1024).fill(-100);
    loud[Math.floor(440 / (48000 / 2048))] = 0;
    melEnergies(loud, fb, out);
    const max = Math.max(...out);
    expect(max).toBeGreaterThan(0.5);
    expect(max).toBeLessThanOrEqual(1);
  });
});

describe('inferno LUT', () => {
  it('generates 256 entries starting near-black', () => {
    const lut = infernoLUT();
    expect(lut.size).toBe(256);
    expect(lut.data).toHaveLength(256 * 4);
    const [r, g, b] = lut.rgba(0);
    expect(r).toBeLessThan(10);
    expect(g).toBeLessThan(10);
    expect(b).toBeLessThan(10);
  });

  it('ends bright', () => {
    const lut = infernoLUT();
    const [r, g] = lut.rgba(1);
    void g;
    expect(r).toBeGreaterThan(200);
    expect(g).toBeGreaterThan(200);
  });
});
