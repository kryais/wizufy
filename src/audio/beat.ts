/**
 * Beat (hit) detection — not tempo detection.
 *
 * Track bass energy (30–150 Hz). Spectral flux = max(0, bass - bassPrev).
 * Rolling window of ~90 flux values (~1.5 s). Beat when
 * flux > mean + 1.6 * stddev, with a 250 ms minimum between beats.
 * Exposes beatIntensity 0..1 so modes can scale their reaction.
 */

export const FLUX_WINDOW = 90;
export const BEAT_THRESHOLD_K = 1.6;
export const BEAT_MIN_INTERVAL_S = 0.25;

export class BeatDetector {
  private flux: number[] = [];
  private bassPrev = 0;
  private lastBeatT = -Infinity;
  intensity = 0;
  isBeat = false;
  beatCount = 0;

  update(bass: number, now: number): { isBeat: boolean; intensity: number } {
    const flux = Math.max(0, bass - this.bassPrev);
    this.bassPrev = bass;

    this.flux.push(flux);
    if (this.flux.length > FLUX_WINDOW) this.flux.shift();

    this.isBeat = false;
    if (this.flux.length >= 10) {
      const mean = this.flux.reduce((a, b) => a + b, 0) / this.flux.length;
      const variance =
        this.flux.reduce((a, b) => a + (b - mean) * (b - mean), 0) / this.flux.length;
      const std = Math.sqrt(variance);
      const threshold = mean + BEAT_THRESHOLD_K * std;
      if (flux > threshold && flux > 0.02 && now - this.lastBeatT >= BEAT_MIN_INTERVAL_S) {
        this.isBeat = true;
        this.lastBeatT = now;
        this.beatCount++;
        const span = Math.max(1e-6, threshold);
        this.intensity = Math.max(0, Math.min(1, (flux - threshold) / span));
      }
    }
    // Decay intensity so modes get a pulse, not a latch.
    this.intensity *= 0.92;
    return { isBeat: this.isBeat, intensity: this.intensity };
  }

  reset(): void {
    this.flux = [];
    this.bassPrev = 0;
    this.lastBeatT = -Infinity;
    this.intensity = 0;
    this.isBeat = false;
    this.beatCount = 0;
  }
}
