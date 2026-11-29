export function parseRange(start, end) {
  const values = [start, end].map((value) => {
    const text = String(value).trim();
    if (!/^[+-]?\d+$/.test(text) || !Number.isSafeInteger(Number(text))) {
      throw new Error('请输入有效的整数，且不要超过安全整数范围。');
    }
    return Number(text);
  });
  const [min, max] = values;
  if (min > max) throw new Error('起始值不能大于结束值。');
  const count = BigInt(max) - BigInt(min) + 1n;
  if (count > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('范围过大，请缩小起始值与结束值的间距。');
  return { min, max, count: Number(count) };
}

export function parseOptions(text) {
  const options = text.split(/[\r\n,，、]+/).map((item) => item.trim()).filter(Boolean);
  if (!options.length) throw new Error('请至少填写一个选项。');
  return options;
}

function cryptoWord() {
  const words = new Uint32Array(2);
  globalThis.crypto.getRandomValues(words);
  return (BigInt(words[0] & 0x1fffff) << 32n) | BigInt(words[1]);
}

export function randomIndex(count, word = cryptoWord) {
  if (!Number.isSafeInteger(count) || count < 1) throw new Error('抽取数量无效。');
  const size = BigInt(count);
  const space = 1n << 53n;
  const limit = space - space % size;
  let value;
  // Discard the uneven tail so every possible result has the same probability.
  do { value = word(); } while (value >= limit);
  return Number(value % size);
}

export function pickNumber(start, end, word) {
  const range = parseRange(start, end);
  return Number(BigInt(range.min) + BigInt(randomIndex(range.count, word)));
}

export function pickOption(text, word) {
  const options = parseOptions(text);
  return options[randomIndex(options.length, word)];
}
