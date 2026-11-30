import type { Palette } from '../ui/palette';

export type ModeId = 'bars' | 'radial' | 'ribbon' | 'spectrogram' | 'idle';

export interface RenderState {
  /** Envelope-smoothed bar values 0..1, length N_BARS. */
  bars: Float32Array;
  /** Raw mel energies 0..1, length N_MELS (spectrogram mode). */
  mel: Float32Array;
  beatIntensity: number;
  isBeat: boolean;
  time: number;
  width: number;
  height: number;
  palette: Palette;
  reducedMotion: boolean;
  /** 0..1 crossfade weight of this mode (loop drives it). */
  alpha: number;
}

export interface Mode {
  id: ModeId;
  draw(ctx: CanvasRenderingContext2D, state: RenderState, dt: number): void;
  resize?(width: number, height: number): void;
}
