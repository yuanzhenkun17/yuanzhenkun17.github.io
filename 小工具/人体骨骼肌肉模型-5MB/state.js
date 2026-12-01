export function createState(all = false) {
  return { groups: { Bones: true, SuperficialMuscles: true, DeepMuscles: all }, hidden: new Set(), isolated: null };
}
export function isVisible(state, id, group) {
  return Boolean(state.groups[group]) && !state.hidden.has(id) && (!state.isolated || state.isolated === id);
}
export function describe(data) {
  const labels = { Location: '位置', Function: '作用', Layer: '层次', Origin: '起点', Insertion: '止点', Innervation: '神经支配', StructureID: '结构编号', GeometryReliability: '模型说明' };
  return {
    title: data.ChineseName || data.label || data.id || '未命名结构',
    english: data.EnglishName || '',
    fields: Object.entries(labels).filter(([key]) => typeof data[key] === 'string' && data[key].trim()).map(([key, label]) => [label, data[key]]),
  };
}
