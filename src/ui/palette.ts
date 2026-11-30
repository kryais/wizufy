/**
 * Palette from album art (§3.5).
 *
 * Compress to 32×32, bucket by 4-bit-per-channel colour, take the five
 * most populous buckets, push saturation up ~20%. Most vivid → --accent,
 * darkest → --bg, lightest → --glow.
 */

export interface Palette {
  accent: string;
  bg: string;
  glow: string;
}

const DEFAULT_PALETTE: Palette = {
  accent: '#7c5cff',
  bg: '#0b0b12',
  glow: '#b9a7ff',
};

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue2rgb = (p: number, q: number, t: number): number => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function toHex(r: number, g: number, b: number): string {
  const h = (n: number): string => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

function boostSaturation(r: number, g: number, b: number, factor = 1.2): [number, number, number] {
  const [h, s, l] = rgbToHsl(r, g, b);
  return hslToRgb(h, Math.min(1, s * factor), l);
}

export function extractPalette(image: HTMLImageElement | HTMLCanvasElement): Palette {
  try {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return DEFAULT_PALETTE;
    ctx.drawImage(image, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    // Bucket by 4-bit-per-channel (16 levels per channel).
    const buckets = new Map<number, { count: number; r: number; g: number; b: number }>();
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 128) continue;
      const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
      const cur = buckets.get(key);
      if (cur) {
        cur.count++;
        cur.r += r;
        cur.g += g;
        cur.b += b;
      } else {
        buckets.set(key, { count: 1, r, g, b });
      }
    }
    if (buckets.size === 0) return DEFAULT_PALETTE;

    const top = [...buckets.values()]
      .map((v) => ({ count: v.count, r: v.r / v.count, g: v.g / v.count, b: v.b / v.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Most vivid = highest saturation * value.
    let accent = top[0];
    let bestVivid = -1;
    for (const c of top) {
      const [, s, l] = rgbToHsl(c.r, c.g, c.b);
      const vivid = s * (0.4 + l);
      if (vivid > bestVivid) {
        bestVivid = vivid;
        accent = c;
      }
    }
    // Darkest / lightest by luminance.
    let darkest = top[0];
    let lightest = top[0];
    let minL = Infinity;
    let maxL = -Infinity;
    for (const c of top) {
      const [, , l] = rgbToHsl(c.r, c.g, c.b);
      if (l < minL) {
        minL = l;
        darkest = c;
      }
      if (l > maxL) {
        maxL = l;
        lightest = c;
      }
    }

    const [ar, ag, ab] = boostSaturation(accent.r, accent.g, accent.b, 1.2);
    return {
      accent: toHex(ar, ag, ab),
      bg: toHex(Math.round(darkest.r), Math.round(darkest.g), Math.round(darkest.b)),
      glow: toHex(Math.round(lightest.r), Math.round(lightest.g), Math.round(lightest.b)),
    };
  } catch {
    return DEFAULT_PALETTE;
  }
}

export function applyPalette(p: Palette): void {
  const root = document.documentElement;
  root.style.setProperty('--accent', p.accent);
  root.style.setProperty('--bg', p.bg);
  root.style.setProperty('--glow', p.glow);
}

export function defaultPalette(): Palette {
  return { ...DEFAULT_PALETTE };
}
