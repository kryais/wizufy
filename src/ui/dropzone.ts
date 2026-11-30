/** Drag-and-drop a local file — the hero interaction. No network, no CORS. */
export function bindDropzone(onFile: (file: File) => void): void {
  const drop = document.getElementById('drop');
  let depth = 0;

  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    depth++;
    drop?.classList.add('show');
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    depth = Math.max(0, depth - 1);
    if (depth === 0) drop?.classList.remove('show');
  });
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    drop?.classList.remove('show');
    const file = e.dataTransfer?.files?.[0];
    if (file) onFile(file);
  });
}

export function bindFilePicker(onFile: (file: File) => void): void {
  const input = document.getElementById('file') as HTMLInputElement | null;
  input?.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) onFile(file);
    input.value = '';
  });
}
