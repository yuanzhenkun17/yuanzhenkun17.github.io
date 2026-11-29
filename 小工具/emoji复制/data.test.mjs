import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categories } from './data.js';

test('包含参考站分类与完整Unicode组合，不重复提取页面导航', () => {
  assert.ok(categories.length >= 17);
  assert.ok(categories.reduce((n, c) => n + c.emojis.length, 0) > 3000);
  for (const emoji of ['😀', '👍', '🐻', '🍎', '🇨🇳']) {
    assert.ok(categories.some((c) => c.emojis.includes(emoji)), emoji);
  }
  assert.equal(new Set(categories.map((c) => c.id)).size, categories.length);
  for (const c of categories) {
    assert.ok(c.title && c.emojis.length);
    assert.equal(new Set(c.emojis).size, c.emojis.length);
    assert.ok(c.emojis.every((e) => !e.includes('<') && e.length > 0));
  }
});
