import { AudioGraph } from './audio/graph';
import { setupBloom } from './render/bloom';
import { RenderLoop } from './render/loop';
import type { ModeId } from './render/types';
import { applyPalette, extractPalette } from './ui/palette';
import { bindDropzone, bindFilePicker } from './ui/dropzone';
import { bindModeButtons, loadMode, saveMode, showHint, hideHint, syncModeButtons } from './ui/controls';

const back = document.getElementById('bloom-back') as HTMLCanvasElement;
const front = document.getElementById('bloom-front') as HTMLCanvasElement;
const gate = document.getElementById('gate')!;
const audio = document.createElement('audio');
audio.preload = 'auto';
audio.loop = true;

const graph = new AudioGraph(audio);
const bloom = setupBloom(back, front);
const initialMode = loadMode();
const loop = new RenderLoop(bloom, () => graph.analyserSource, () => graph.sampleRate, initialMode);
loop.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
loop.start();

const beatEl = document.getElementById('beat');
loop.onBeat = (intensity) => {
  if (!beatEl) return;
  beatEl.classList.add('on');
  beatEl.style.opacity = String(0.3 + intensity * 0.7);
  setTimeout(() => beatEl.classList.remove('on'), 120);
};

function setMode(id: ModeId): void {
  loop.setMode(id);
  saveMode(id);
  syncModeButtons(id);
}
bindModeButtons(setMode);
syncModeButtons(initialMode);

let begun = false;
async function begin(): Promise<void> {
  if (begun) return;
  begun = true;
  gate.classList.add('hidden');
  await graph.ensureContext();
}

gate.addEventListener('click', () => void begin());
gate.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') void begin();
});

const trackEl = document.getElementById('track');
const playBtn = document.getElementById('btn-play') as HTMLButtonElement;
const micBtn = document.getElementById('btn-mic') as HTMLButtonElement;

async function handleFile(file: File): Promise<void> {
  await begin();
  graph.stopMic();
  micBtn.setAttribute('aria-pressed', 'false');
  graph.loadFile(file);
  if (trackEl) trackEl.textContent = file.name;
  try {
    await graph.play();
    playBtn.textContent = 'Pause';
    playBtn.setAttribute('aria-pressed', 'true');
    // Palette from artwork embedded in the file (best-effort).
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        applyPalette(extractPalette(img));
        URL.revokeObjectURL(url);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    } catch {
      /* palette stays default */
    }
  } catch (err) {
    showHint(`Could not play that file: ${(err as Error).message}`);
  }
}

bindDropzone((f) => void handleFile(f));
bindFilePicker((f) => void handleFile(f));

document.getElementById('btn-open')?.addEventListener('click', () => {
  document.getElementById('file')?.click();
});

playBtn.addEventListener('click', () => {
  void (async () => {
    await begin();
    if (graph.playing) {
      graph.pause();
      playBtn.textContent = 'Play';
      playBtn.setAttribute('aria-pressed', 'false');
    } else {
      await graph.play();
      playBtn.textContent = 'Pause';
      playBtn.setAttribute('aria-pressed', 'true');
    }
  })();
});

micBtn.addEventListener('click', () => {
  void (async () => {
    await begin();
    if (graph.micActive) {
      graph.stopMic();
      micBtn.setAttribute('aria-pressed', 'false');
      if (trackEl) trackEl.textContent = '— idle';
    } else {
      try {
        await graph.startMic();
        micBtn.setAttribute('aria-pressed', 'true');
        if (trackEl) trackEl.textContent = 'microphone';
      } catch (err) {
        showHint(`Microphone unavailable: ${(err as Error).message}`);
      }
    }
  })();
});

document.getElementById('vol')?.addEventListener('input', (e) => {
  graph.setVolume(parseFloat((e.target as HTMLInputElement).value));
});

document.getElementById('btn-png')?.addEventListener('click', () => loop.savePNG());
document.getElementById('hint-x')?.addEventListener('click', hideHint);

// DRM-silence tell (§7.3): all zeros for >2 s while the element reports playing.
let silentSince: number | null = null;
setInterval(() => {
  const src = graph.analyserSource;
  if (!src || !graph.playing) {
    silentSince = null;
    return;
  }
  if (src.isSilent()) {
    if (silentSince === null) silentSince = Date.now();
    else if (Date.now() - silentSince > 2000) {
      showHint(
        'The analyser sees silence while music plays. Protected streams (Spotify / Apple Music) cannot be routed through Web Audio — try a local file or the microphone.',
      );
    }
  } else {
    silentSince = null;
  }
}, 500);

// Touch devices: keep HUD visible.
if ('ontouchstart' in window) document.body.classList.add('touch');
