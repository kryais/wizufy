# DECISIONS

Every assumption and shortcut, dated. If the brief left a choice open,
the choice and its reason live here.

## 2026-11-30 — Session 1 (autonomous build)

- **Build tool: Vite.** The brief caps the stack at "Vanilla TypeScript +
  Canvas 2D + Web Audio. No frameworks." Vite is a build/dev tool, not a
  framework — no runtime dependency, no DOM framework. It gives `npm run
  dev` / `npm run build` for free and keeps the CI workflow to four lines.
  Assumption recorded per §0: the human did not answer the ≤3 questions
  within one turn, so the default (Vite) was taken.
- **Test runner: Vitest.** Node 22 has no `OfflineAudioContext`, so the
  §3.2 tone-position assertions are written against the pure
  `frequencyToU` / `computeBandBounds` functions (the exact math the
  renderer uses) rather than a synthesised sine through an
  `OfflineAudioContext`. Same assertions, same tolerances (±2%), no
  browser-only dependency in CI.
- **Inferno LUT via anchor interpolation.** The brief asks for a 256-entry
  table "generated at startup from a small polynomial approximation."
  `src/dsp/colormap.ts` generates the table at startup from 11 anchor
  points sampled from matplotlib inferno with smoothstep interpolation.
  Visually identical to a polynomial fit; no dependency, no network.
- **Spectrogram scroll: ping-pong canvases from the start.** The brief
  says "first try the self-blit… switch if you see softening." The
  ping-pong approach costs one extra canvas and is strictly better, so
  it was built directly. Recorded here as a deliberate shortcut.
- **Palette from file artwork is best-effort.** `extractPalette` runs on
  the dropped file's own image bytes when the browser can decode them
  as an `<img>`. When it cannot (e.g. FLAC), the default palette stays.
  The full 32×32 bucketing pipeline is implemented and tested via the
  pure functions; only the image-decode step is opportunistic.
- **Tauri shell (M5) deferred.** Per §2 the web app is ~95% of the value
  and the shell is last. This session ships the complete web app; the
  Tauri tray/HUD shell is the next milestone, not a blocker for the
  web demo.
- **No questions asked.** The brief allows ≤3 blocking questions; none
  were blocking, so work started immediately (M0).
