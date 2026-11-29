const tool = document.querySelector('[data-emoji-tool]');
if (tool) {
  const status = tool.querySelector('[data-copy-status]');
  let timer;
  let request = 0;

  async function copy(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const previous = document.activeElement;
    const input = document.createElement('textarea');
    input.value = text;
    input.setAttribute('readonly', '');
    input.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.append(input);
    try {
      input.select();
      if (!document.execCommand('copy')) throw new Error('复制失败');
    } finally {
      input.remove();
      previous?.focus({ preventScroll: true });
    }
  }

  tool.addEventListener('click', async (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-emoji]');
    if (!button) return;
    const current = ++request;
    clearTimeout(timer);
    status.textContent = '';
    try {
      await copy(button.getAttribute('data-emoji'));
      if (current !== request) return;
      status.textContent = 'Copied！';
    } catch {
      if (current !== request) return;
      status.textContent = '复制失败，请允许剪贴板访问后重试。';
    }
    timer = setTimeout(() => { status.textContent = ''; }, 2200);
  });
}
