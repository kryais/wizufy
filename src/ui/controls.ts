import type { ModeId } from '../render/types';

export const MODE_ORDER: ModeId[] = ['bars', 'radial', 'ribbon', 'spectrogram', 'idle'];

export function loadMode(): ModeId {
  try {
    const saved = localStorage.getItem('wizufy.mode');
    if (saved && (MODE_ORDER as string[]).includes(saved)) return saved as ModeId;
  } catch {
    /* private mode */
  }
  return 'bars';
}

export function saveMode(id: ModeId): void {
  try {
    localStorage.setItem('wizufy.mode', id);
  } catch {
    /* ignore */
  }
}

export function bindModeButtons(onMode: (id: ModeId) => void): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>('#hud [data-mode]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      onMode(btn.dataset.mode as ModeId);
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 5) {
      onMode(MODE_ORDER[n - 1]);
    }
  });
}

export function syncModeButtons(current: ModeId): void {
  document.querySelectorAll<HTMLButtonElement>('#hud [data-mode]').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.mode === current ? 'true' : 'false');
  });
}

export function showHint(text: string): void {
  const hint = document.getElementById('hint');
  const body = document.getElementById('hint-text');
  if (!hint || !body) return;
  body.textContent = text;
  hint.classList.add('show');
}

export function hideHint(): void {
  document.getElementById('hint')?.classList.remove('show');
}
