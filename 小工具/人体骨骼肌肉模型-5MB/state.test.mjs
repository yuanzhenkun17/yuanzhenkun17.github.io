import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, isVisible, describe } from './state.js';

test('默认显示骨骼和浅层肌肉，深层隐藏', () => {
  const state = createState();
  assert.ok(isVisible(state, 'a', 'Bones'));
  assert.ok(isVisible(state, 'b', 'SuperficialMuscles'));
  assert.ok(!isVisible(state, 'c', 'DeepMuscles'));
});
test('隐藏、独显和恢复状态不会丢失分组规则', () => {
  const state = createState();
  state.hidden.add('a');
  assert.ok(!isVisible(state, 'a', 'Bones'));
  state.isolated = 'b';
  assert.ok(isVisible(state, 'b', 'SuperficialMuscles'));
  assert.ok(!isVisible(state, 'c', 'Bones'));
  state.groups.Bones = false;
  state.isolated = 'a';
  assert.ok(!isVisible(state, 'a', 'Bones'));
  const restored = createState(true);
  assert.ok(isVisible(restored, 'a', 'Bones'));
  assert.ok(isVisible(restored, 'b', 'DeepMuscles'));
});
test('说明仅展示已有资料，中文名称和ID保留', () => {
  const info = describe({ ChineseName: '舌骨', EnglishName: 'hyoid', Location: '颈部', StructureID: 'FMA1' });
  assert.equal(info.title, '舌骨');
  assert.ok(info.fields.some(([key, value]) => key === '位置' && value === '颈部'));
  assert.ok(!info.fields.some(([key]) => key === '起点'));
});
