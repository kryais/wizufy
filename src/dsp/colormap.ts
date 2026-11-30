/**
 * Inferno colormap: 256-entry lookup table generated at startup from a
 * small polynomial-style approximation (anchor interpolation). No
 * dependency, no network.
 *
 * Anchors sampled from the matplotlib inferno colormap.
 */

const ANCHORS: Array<[number, number, number, number]> = [
  // t, r, g, b
  [0.0, 0, 0, 4],
  [0.1, 27, 12, 65],
  [0.2, 74, 12, 107],
  [0.3, 120, 28, 109],
  [0.4, 165, 44, 96],
  [0.5, 207, 68, 70],
  [0.6, 237, 105, 37],
  [0.7, 251, 155, 6],
  [0.8, 247, 209, 61],
  [0.9, 252, 255, 164],
  [1.0, 252, 255, 164],
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export class InfernoLUT {
  readonly size = 256;
  /** RGBA, 256*4 */
  readonly data: Uint8ClampedArray;

  constructor() {
    this.data = new Uint8ClampedArray(this.size * 4);
    for (let i = 0; i < this.size; i++) {
      const t = i / (this.size - 1);
      const [r, g, b] = this.sample(t);
      const o = i * 4;
      this.data[o] = r;
      this.data[o + 1] = g;
      this.data[o + 2] = b;
      this.data[o + 3] = 255;
    }
  }

  private sample(t: number): [number, number, number] {
    if (t <= 0) return [ANCHORS[0][1], ANCHORS[0][2], ANCHORS[0][3]];
    if (t >= 1) {
      const last = ANCHORS[ANCHORS.length - 1];
      return [last[1], last[2], last[3]];
    }
    for (let i = 0; i < ANCHORS.length - 1; i++) {
      const a = ANCHORS[i];
      const b = ANCHORS[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const u = (t - a[0]) / (b[0] - a[0]);
        // smoothstep for a slightly softer gradient
        const s = u * u * (3 - 2 * u);
        return [lerp(a[1], b[1], s), lerp(a[2], b[2], s), lerp(a[3], b[3], s)];
      }
    }
    return [0, 0, 0];
  }

  rgba(t: number): [number, number, number, number] {
    const i = Math.max(0, Math.min(this.size - 1, Math.round(t * (this.size - 1))));
    const o = i * 4;
    return [this.data[o], this.data[o + 1], this.data[o + 2], this.data[o + 3]];
  }

  css(t: number): string {
    const [r, g, b] = this.rgba(t);
    return `rgb(${r},${g},${b})`;
  }
}

let shared: InfernoLUT | null = null;
export function infernoLUT(): InfernoLUT {
  if (!shared) shared = new InfernoLUT();
  return shared;
}
