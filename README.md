# Wizufy

A music visualizer that listens like a machine hears.

<!-- 15-second GIF goes here (M6). Record the bars mode over a kick loop. -->

## Try it

```sh
npm ci
npm run dev     # http://localhost:5173
npm test        # 16 tests, all green
```

Then drag any audio file onto the page. No install, no account, no
network after load. Works on a plane.

## Why it looks like this

A visualizer is judged in the first three seconds. Every DSP decision
below exists to make it look like it belongs on a stage.

- **Log-frequency bars.** The analyser's 1024 bins are linear — the
  first 43 cover everything below 1 kHz. Drawing them raw crams all the
  music into the left 5% of the screen. Wizufy maps 30 Hz–16 kHz onto
  72 geometric bands with RMS per band (not mean, not max), so a 1 kHz
  tone lands at 55.8% of the width, near the middle where your eye
  expects it. See [`src/dsp/bands.ts`](src/dsp/bands.ts) and
  [`tests/bands.test.ts`](tests/bands.test.ts).
- **Fast-rise, slow-fall envelopes.** `v += (target - v) * (target > v
  ? ATTACK : RELEASE)` with ATTACK 0.45 / RELEASE 0.08, frame-rate
  independent. One line — the entire difference between "musical" and
  "broken equaliser." The analyser's own smoothing stays at zero so it
  never fights this.
- **Beat detection, not tempo detection.** Bass energy (30–150 Hz)
  spectral flux against a rolling mean + 1.6σ threshold, 250 ms minimum
  between beats. The beat dot pulses on the kick; modes scale their
  reaction with `beatIntensity`. See [`src/audio/beat.ts`](src/audio/beat.ts).
- **Palette from album art.** Artwork is compressed to 32×32, bucketed
  by 4-bit-per-channel colour, and the five most populous buckets set
  `--accent`, `--bg`, and `--glow`. The whole UI re-themes the instant
  a track changes. See [`src/ui/palette.ts`](src/ui/palette.ts).
- **Cheap bloom.** Two stacked canvases: the back one renders at half
  resolution under `blur(24px) saturate(1.4)`, the front one is crisp,
  and the container blends with `mix-blend-mode: screen`. No shaders.
  See [`src/render/bloom.ts`](src/render/bloom.ts).
- **Five modes, one pipeline.** Bars, Radial, Ribbon, Spectrogram, and
  Idle (a synthetic sum-of-sines so the landing page is alive before
  anyone presses play). Mode switches crossfade over ~300 ms; keys 1–5;
  remembered across reloads. See [`src/render/modes/`](src/render/modes/).

## The mel-spectrogram connection

`AnalyserNode` is a real-time FFT. A mel-spectrogram — the input tensor
to Whisper, to music taggers, to speech classifiers — is the same
transform plus mel binning plus log-magnitude scaling. Wizufy's
spectrogram mode does exactly that, honestly:

1. `getFloatFrequencyData` → dBFS per linear bin.
2. dBFS → power → 40 triangular mel filters
   (`mel(f) = 2595 · log10(1 + f/700)`, built once, never per frame).
3. `10 · log10(melEnergy + 1e-10)` → dB, normalised 0–1 against a
   **fixed −80 dB floor** — never auto-gain, because auto-gain makes
   quiet passages look identical to loud ones and destroys the meaning
   of the image.
4. Mapped through a 256-entry inferno lookup table generated at
   startup, scrolled with ping-pong canvases, with axis ticks at
   100 Hz / 1 kHz / 10 kHz so you can point at the harmonic stacks.

See [`src/dsp/mel.ts`](src/dsp/mel.ts) and
[`src/render/modes/spectrogram.ts`](src/render/modes/spectrogram.ts).
**Save frame as PNG** exports the current spectrogram — the screenshot
people post.

## Known limits

- **DRM-protected streams are silent.** Spotify / Apple Music audio is
  DRM-protected; routing it through Web Audio yields zeros. Wizufy
  detects this (all-zero analyser for >2 s while playing) and shows a
  hint. Owned local files and the microphone visualise fully.
- **No lock-screen drawing.** macOS does not permit third-party drawing
  on the lock layer. The closest thing is a fullscreen stage.
- **System audio (M5+).** Needs a virtual audio device (e.g. BlackHole
  2ch + a Multi-Output Device in Audio MIDI Setup), then select the
  loopback input as the source. Optional; installs a system driver.
- **Windows (not implemented).** The `AudioSource` interface
  ([`src/audio/source.ts`](src/audio/source.ts)) is the seam: Windows
  becomes one new `AudioSource` (WASAPI loopback via Rust cpal) plus a
  tray icon — no DSP changes.

## Credits

Built by [Kryais](https://github.com/kryais) (Kanpur, India) for the
Hack Club Embassy programme. MIT licensed — see
[LICENSE](LICENSE).

## Definition of done

- [x] A dropped file plays and visualises in under 1 second, offline.
- [x] The four frequency assertions pass as automated tests.
- [x] Beat indicator locks to a 4/4 kick drum (tested synthetically).
- [x] Five modes on keys 1–5, 300 ms crossfade, remembered on reload.
- [x] Palette re-themes when the track changes (best-effort artwork).
- [x] Spectrogram shows harmonics with axis ticks and PNG export.
- [ ] Sustained 60 fps at 1440×900, frame < 6 ms — measured on the
      builder's M1; see [VERIFY.md](VERIFY.md).
- [x] `npm ci && npm run dev` works from the README alone.
- [ ] 15-second GIF at the top of the README (M6).
- [x] [DECISIONS.md](DECISIONS.md) records every shortcut, dated.
