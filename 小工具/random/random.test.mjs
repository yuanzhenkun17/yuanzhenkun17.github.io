import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseRange, parseOptions, randomIndex, pickNumber, pickOption } from './random.js';

test('整数区间支持负数、空白及同值端点', () => {
  assert.deepEqual(parseRange(' -3 ', '2'), { min: -3, max: 2, count: 6 });
  assert.deepEqual(parseRange('7', '7'), { min: 7, max: 7, count: 1 });
});
test('拒绝空白、小数、不安全值、颠倒及过宽区间', () => {
  for (const [a, b] of [['', '1'], [' ', '1'], ['1.2', '3'], ['NaN', '3'], ['Infinity', '3'], ['1e2', '200'], ['3', '1'], ['0', '9007199254740992'], ['-9007199254740991', '9007199254740991']]) {
    assert.throws(() => parseRange(a, b));
  }
});
test('选项支持中英文分隔符并保留重复项权重', () => {
  assert.deepEqual(parseOptions(' 张三，李四\n王五、张三,, '), ['张三', '李四', '王五', '张三']);
  assert.throws(() => parseOptions(' ，\n、,'));
});
test('拒绝采样避免取模偏差并覆盖首尾索引', () => {
  assert.equal(randomIndex(3, () => 0n), 0);
  assert.equal(randomIndex(3, () => 2n), 2);
  const values = [(1n << 53n) - 1n, 2n];
  assert.equal(randomIndex(3, () => values.shift()), 2);
  assert.equal(values.length, 0);
  assert.equal(randomIndex(1, () => 0n), 0);
  assert.throws(() => randomIndex(0));
});
test('抽取包含两个数字端点且不构建区间数组', () => {
  assert.equal(pickNumber('-3', '2', () => 0n), -3);
  assert.equal(pickNumber('-3', '2', () => 5n), 2);
  assert.equal(pickNumber('8', '8', () => 0n), 8);
  assert.equal(pickNumber('0', '9007199254740990', () => 0n), 0);
});
test('单项可反复抽取，文字作为普通字符串保留', () => {
  assert.equal(pickOption('张三', () => 0n), '张三');
  assert.equal(pickOption('张三', () => 0n), '张三');
  assert.equal(pickOption('<img src=x onerror=alert(1)>', () => 0n), '<img src=x onerror=alert(1)>');
});
