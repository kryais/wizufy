import { describe, expect, it } from 'vitest';
import { BeatDetector } from '../src/audio/beat';

describe('beat detection (§3.4)', () => {
  it('tracks a 120 BPM kick (4/4 loop)', () => {
    const det = new BeatDetector();
    // 120 BPM → 0.5 s per beat. Simulate 8 bars = 32 beats at 60 fps.
    let hits = 0;
    let t = 0;
    const dt = 1 / 60;
    for (let frame = 0; frame < 60 * 16; frame++) {
      t += dt;
      const beatPhase = t % 0.5;
      // Kick: sharp bass spike decaying over ~100 ms.
      const bass = beatPhase < 0.1 ? 1.0 - beatPhase * 5 : 0.05;
      const res = det.update(bass, t);
      if (res.isBeat) hits++;
    }
    // 16 s at 120 BPM = 32 beats. Allow ±4 for edge effects.
    expect(hits).toBeGreaterThanOrEqual(28);
    expect(hits).toBeLessThanOrEqual(36);
  });

  it('does not strobe on a sustained bass note', () => {
    const det = new BeatDetector();
    let hits = 0;
    for (let frame = 0; frame < 60 * 5; frame++) {
      const res = det.update(0.8, frame / 60);
      if (res.isBeat) hits++;
    }
    expect(hits).toBeLessThanOrEqual(2);
  });

  it('exposes beatIntensity 0..1', () => {
    const det = new BeatDetector();
    let sawIntensity = false;
    for (let frame = 0; frame < 60 * 4; frame++) {
      const t = frame / 60;
      const bass = t % 0.5 < 0.08 ? 1 : 0.05;
      const res = det.update(bass, t);
      expect(res.intensity).toBeGreaterThanOrEqual(0);
      expect(res.intensity).toBeLessThanOrEqual(1);
      if (res.isBeat) sawIntensity = true;
    }
    expect(sawIntensity).toBe(true);
  });
});
