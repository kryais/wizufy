import { FFT_SIZE, N_BINS } from '../dsp/bands';
import type { AudioBuffers, AudioSource } from './source';

/**
 * Thin wrapper around AnalyserNode.
 *
 * - fftSize 2048, smoothingTimeConstant 0 (envelopes are our job).
 * - Primary read: getByteFrequencyData (0..255, dB-scaled).
 * - Spectrogram read: getFloatFrequencyData (raw dBFS).
 */
export class AnalyserSource implements AudioSource {
  readonly freq: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(N_BINS));
  readonly float: Float32Array<ArrayBuffer> = new Float32Array(new ArrayBuffer(N_BINS * 4));
  readonly label = 'analyser';

  constructor(readonly analyser: AnalyserNode) {
    analyser.fftSize = FFT_SIZE;
    analyser.smoothingTimeConstant = 0;
    analyser.minDecibels = -100;
    analyser.maxDecibels = -30;
  }

  getBuffers(): AudioBuffers {
    this.analyser.getByteFrequencyData(this.freq);
    this.analyser.getFloatFrequencyData(this.float);
    return { freq: this.freq, float: this.float };
  }

  /** True when every bin is zero — the DRM-silence tell (§7.3). */
  isSilent(): boolean {
    for (let i = 0; i < this.freq.length; i++) {
      if (this.freq[i] !== 0) return false;
    }
    return true;
  }
}
