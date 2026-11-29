import { pickNumber, pickOption } from './random.js';

const tool = document.querySelector('[data-random-tool]');
if (tool) {
  const form = tool.querySelector('form');
  const start = tool.querySelector('[name="start"]');
  const end = tool.querySelector('[name="end"]');
  const options = tool.querySelector('[name="options"]');
  const numberFields = tool.querySelector('[data-number-fields]');
  const optionFields = tool.querySelector('[data-options-fields]');
  const result = tool.querySelector('[data-result]');
  const error = tool.querySelector('[data-error]');
  const button = tool.querySelector('[type="submit"]');
  const mode = () => form.querySelector('[name="mode"]:checked').value;

  function reset() {
    result.textContent = '等待抽取';
    error.textContent = '';
    button.innerHTML = '抽取一次 <span aria-hidden="true">↗</span>';
  }

  form.addEventListener('input', reset);
  form.addEventListener('change', () => {
    numberFields.hidden = mode() !== 'number';
    optionFields.hidden = mode() !== 'options';
    reset();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      const choice = mode() === 'number' ? pickNumber(start.value, end.value) : pickOption(options.value);
      result.textContent = String(choice);
      error.textContent = '';
      button.innerHTML = '再抽一次 <span aria-hidden="true">↗</span>';
    } catch (cause) {
      result.textContent = '等待抽取';
      error.textContent = cause instanceof Error ? cause.message : '暂时无法抽取，请检查输入后重试。';
    }
  });
  button.disabled = false;
}
