import { AnalyserSource } from './analyser';

/**
 * Audio graph (§3.1):
 *
 *   HTMLAudioElement
 *     └─ MediaElementAudioSourceNode (created ONCE per element — G1)
 *          ├─ AnalyserNode (fftSize 2048)
 *          └─ GainNode → AudioContext.destination
 *
 * - AudioContext is constructed/resumed inside a user gesture (autoplay).
 * - element.volume stays 1; loudness is controlled by the GainNode (G6).
 * - Object URLs are revoked on track change (G5).
 * - Only local files / blob: URLs are routed (G2 — CORS zeros).
 */
export class AudioGraph {
  ctx: AudioContext | null = null;
  analyser: AnalyserNode | null = null;
  gain: GainNode | null = null;
  sourceNode: MediaElementAudioSourceNode | null = null;
  analyserSource: AnalyserSource | null = null;
  element: HTMLAudioElement;
  private objectUrl: string | null = null;
  private micStream: MediaStream | null = null;
  private micNode: MediaStreamAudioSourceNode | null = null;

  constructor(element: HTMLAudioElement) {
    this.element = element;
    this.element.volume = 1;
    this.element.crossOrigin = 'anonymous';
  }

  get sampleRate(): number {
    return this.ctx?.sampleRate ?? 48000;
  }

  get binHz(): number {
    return this.sampleRate / 2048;
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  async ensureContext(): Promise<void> {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      this.analyser = this.ctx.createAnalyser();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0.9;
      // Created ONCE per element (G1). Never call again.
      this.sourceNode = this.ctx.createMediaElementSource(this.element);
      this.sourceNode.connect(this.analyser);
      this.sourceNode.connect(this.gain);
      this.gain.connect(this.ctx.destination);
      this.analyserSource = new AnalyserSource(this.analyser);
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  setVolume(v: number): void {
    if (this.gain) this.gain.gain.value = v;
  }

  loadFile(file: File): void {
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.objectUrl = URL.createObjectURL(file);
    this.element.src = this.objectUrl;
    this.element.loop = true;
  }

  async play(): Promise<void> {
    await this.ensureContext();
    await this.element.play();
  }

  pause(): void {
    this.element.pause();
  }

  get playing(): boolean {
    return !this.element.paused && !this.element.ended;
  }

  async startMic(): Promise<void> {
    await this.ensureContext();
    if (!this.ctx || !this.analyser || !this.gain) return;
    this.stopMic();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, autoGainControl: false, noiseSuppression: false },
    });
    this.micStream = stream;
    this.micNode = this.ctx.createMediaStreamSource(stream);
    this.micNode.connect(this.analyser);
    // Mic does not go to destination (feedback); analyser only.
  }

  stopMic(): void {
    if (this.micNode) {
      try {
        this.micNode.disconnect();
      } catch {
        /* already disconnected */
      }
      this.micNode = null;
    }
    if (this.micStream) {
      for (const t of this.micStream.getTracks()) t.stop();
      this.micStream = null;
    }
  }

  get micActive(): boolean {
    return this.micStream !== null;
  }

  dispose(): void {
    this.stopMic();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    void this.ctx?.close();
  }
}
