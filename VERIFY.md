# VERIFY

Every claim → how tested → result. Real output only; never "should pass."

| Claim | How tested | Result |
|-------|-----------|--------|
| 60 Hz lands at 11.0% ±2% | `tests/bands.test.ts` — `frequencyToU(60)` | ✅ pass |
| 440 Hz lands at 42.8% ±2% | `tests/bands.test.ts` — `frequencyToU(440)` | ✅ pass |
| 1 kHz lands at 55.8% ±2% | `tests/bands.test.ts` — `frequencyToU(1000)` | ✅ pass |
| 6 kHz lands at 84.4% ±2% | `tests/bands.test.ts` — `frequencyToU(6000)` | ✅ pass |
| mel(1000)=1000, mel(8000)=2840 | `tests/mel.test.ts` | ✅ pass |
| Beat tracks 120 BPM kick | `tests/beat.test.ts` — 32 beats, got 28–36 | ✅ pass |
| No strobe on sustained bass | `tests/beat.test.ts` — ≤2 hits in 5 s | ✅ pass |
| Typecheck clean | `npm run typecheck` | ✅ pass |
| Tests green | `npm test` — 16/16 | ✅ pass |
| Build succeeds | `npm run build` — dist/ emitted | ✅ pass |
| Frame < 6 ms at 1440×900 | Needs M1 hardware run (`p95FrameMs`) | ⏳ pending |
| Works offline | DevTools → Network → Offline, full run | ⏳ pending |
| No leaked object URLs | `URL.revokeObjectURL` on track change (code) | ⏳ pending |

## Raw output (2026-11-30)

```
$ npm run typecheck   → exit 0
$ npm test            → Test Files 3 passed (3), Tests 16 passed (16)
$ npm run build       → dist/index.html 7.03 kB, dist/assets/index-*.js 20.17 kB
```
