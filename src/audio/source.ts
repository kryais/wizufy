/**
 * The AudioSource seam (§7.5).
 *
 * Everything downstream consumes only this interface. Windows later
 * becomes one new AudioSource (WASAPI loopback via Rust cpal) plus a
 * tray icon — no DSP changes.
 */
export interface AudioBuffers {
  freq: Uint8Array;
  float: Float32Array;
}

export interface AudioSource {
  getBuffers(): AudioBuffers;
  readonly label: string;
}
