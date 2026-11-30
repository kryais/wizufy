# PROGRESS

Milestone log + next-session handoff. Update at the end of every session.

## Milestones

### M0 — Bootstrap (2026-11-30)
- [x] Repo scaffold: package.json, tsconfig, Vite, index.html, CI.
- [x] Drop a file → one grey bar moves (bars mode, log axis).

### M1 — Log mapping, envelopes, beats (2026-11-30)
- [x] `src/dsp/bands.ts`: log mapping, RMS, envelopes, bass energy.
- [x] `src/audio/beat.ts`: flux + rolling threshold.
- [x] Tests: 4 tone positions, RMS, envelope shape, bass band.

### M2 — Palette, bloom, type, idle, crossfade (2026-11-30)
- [x] `src/ui/palette.ts`: 32×32 bucketing → accent/bg/glow.
- [x] `src/render/bloom.ts`: half-res back + CSS blur, screen blend.
- [x] Idle mode (synthetic sines) + 400 ms crossfade into real audio.
- [x] Mode crossfade ~300 ms, keys 1–5, localStorage persistence.
- [x] Frame budget measured in-loop (`p95FrameMs`); needs M1 hardware run.

### M3 — Mel filterbank, scroll, ticks, PNG (2026-11-30)
- [x] `src/dsp/mel.ts`: 40 triangular filters, fixed −80 dB floor.
- [x] `src/dsp/colormap.ts`: 256-entry inferno LUT at startup.
- [x] `src/render/modes/spectrogram.ts`: ping-pong scroll, ticks, PNG.

### M4 — Radial + ribbon, perf pass (2026-11-30)
- [x] Radial (mirrored, bass-tied rotation), Ribbon (Catmull-Rom).
- [x] Perf: cached band bounds, one analyser read per frame.
- [ ] Measured < 6 ms at 1440×900 on M1 (VERIFY.md).

### M5 — Tauri shell + tray (not started)
- [ ] Tauri v2 shell, LSUIElement tray, HUD click-through, .dmg release.

### M6 — README, GIF, JSON (partial)
- [x] README, project.json, VERIFY.md, DECISIONS.md, HOURS.md.
- [ ] 15-second GIF at the top of the README.

## Next session — first three actions

1. Run `npm run dev`, drop a real song, and watch bars + beat dot for
   60 seconds. Note anything that looks wrong before touching code.
2. Measure frame time on the M1 at 1440×900 (loop exposes
   `p95FrameMs()`); record the number in VERIFY.md.
3. Record the 15-second GIF and drop it at the top of the README.
