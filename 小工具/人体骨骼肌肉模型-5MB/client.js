import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createState, isVisible, describe } from './state.js';

const root = document.querySelector('[data-anatomy]');
if (root) init(root);

async function init(root) {
  const viewer = root.querySelector('[data-viewer]');
  const status = root.querySelector('[data-loading]');
  const search = root.querySelector('[data-search]');
  const list = root.querySelector('[data-list]');
  const hide = root.querySelector('[data-hide]');
  const isolate = root.querySelector('[data-isolate]');
  const restore = root.querySelector('[data-restore]');
  const reset = root.querySelector('[data-reset]');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    status.textContent = '当前浏览器无法使用 WebGL，请更换支持 3D 的浏览器后重试。';
    root.dataset.status = 'error';
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', '人体三维模型，可拖动旋转、滚轮缩放，也可用结构列表选择');
  viewer.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = false;
  controls.enablePan = true;
  const ambient = new THREE.HemisphereLight(0xffffff, 0x45454b, 2.4);
  scene.add(ambient);
  const key = new THREE.DirectionalLight(0xffffff, 2.8);
  key.position.set(3, 4, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdde6ff, 1.4);
  fill.position.set(-3, 2, -4);
  scene.add(fill);
  let state = createState();
  let meshes = [];
  let selected = null;
  let model = null;
  let frame = 0;
  let disposed = false;
  let pointer = null;
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let homeCenter = new THREE.Vector3();
  let homeDistance = 3;

  function render() {
    frame = 0;
    if (!disposed && !document.hidden) renderer.render(scene, camera);
  }
  function invalidate() {
    if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(render);
  }
  controls.addEventListener('change', invalidate);
  function resize() {
    const width = viewer.clientWidth;
    const height = viewer.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    invalidate();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(viewer);
  resize();

  function setInfo(mesh) {
    const info = mesh ? describe(mesh.userData) : { title: '选择一个结构', english: '点击模型，或在上方列表中选择。', fields: [] };
    root.querySelector('[data-name]').textContent = info.title;
    root.querySelector('[data-english]').textContent = info.english;
    const details = root.querySelector('[data-details]');
    details.replaceChildren();
    for (const [label, text] of info.fields) {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = text;
      details.append(dt, dd);
    }
    hide.disabled = isolate.disabled = !mesh;
  }
  function select(mesh) {
    if (selected) selected.material.emissive.setHex(0x000000);
    selected = mesh;
    if (mesh) mesh.material.emissive.setHex(0x33536b);
    setInfo(mesh);
    list.querySelectorAll('[data-select-id]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.selectId === mesh?.userData.id));
    });
    root.dataset.selected = mesh?.userData.id || '';
    invalidate();
  }
  function applyVisibility() {
    for (const mesh of meshes) mesh.visible = isVisible(state, mesh.userData.id, mesh.userData.group);
    if (selected && !selected.visible) select(null);
    root.dataset.visibleCount = String(meshes.filter((mesh) => mesh.visible).length);
    list.querySelectorAll('[data-eye-id]').forEach((button) => {
      const mesh = meshes.find((item) => item.userData.id === button.dataset.eyeId);
      button.setAttribute('aria-pressed', String(mesh.visible));
      button.setAttribute('aria-label', `${mesh.visible ? '隐藏' : '显示'}${mesh.userData.ChineseName}`);
      button.querySelector('[data-eye-slash]').style.display = mesh.visible ? 'none' : '';
    });
    invalidate();
  }
  function resetCamera() {
    controls.target.copy(homeCenter);
    camera.position.copy(homeCenter).add(new THREE.Vector3(0, .05 * homeDistance, homeDistance));
    controls.update();
    invalidate();
  }
  function populateList() {
    const query = search.value.trim().toLocaleLowerCase();
    list.replaceChildren();
    for (const mesh of meshes) {
      const data = mesh.userData;
      if (!state.groups[data.group]) continue;
      if (query && !`${data.ChineseName} ${data.EnglishName} ${data.id}`.toLocaleLowerCase().includes(query)) continue;
      const row = document.createElement('div');
      row.className = 'structure-row';
      const eye = document.createElement('button');
      eye.type = 'button';
      eye.className = 'eye-toggle';
      eye.dataset.eyeId = data.id;
      eye.setAttribute('aria-pressed', String(mesh.visible));
      eye.setAttribute('aria-label', `${mesh.visible ? '隐藏' : '显示'}${data.ChineseName}`);
      eye.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path data-eye-slash d="m3 3 18 18"/></svg>';
      eye.querySelector('[data-eye-slash]').style.display = mesh.visible ? 'none' : '';
      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'structure-select';
      name.dataset.selectId = data.id;
      name.setAttribute('aria-pressed', String(selected === mesh));
      name.textContent = data.ChineseName || data.label;
      row.append(eye, name);
      list.append(row);
    }
    if (!list.children.length) {
      const empty = document.createElement('p');
      empty.className = 'list-empty';
      empty.textContent = '没有找到匹配的结构';
      list.append(empty);
    }
  }

  try {
    const gltf = await new GLTFLoader().loadAsync('/models/anatomy/anatomy.glb', (event) => {
      if (event.total) status.textContent = `正在加载人体模型… ${Math.round(event.loaded / event.total * 100)}%`;
    });
    model = gltf.scene;
    if (disposed) { disposeModel(model); return; }
    model.traverse((object) => {
      if (!object.isMesh) return;
      let parent = object.parent;
      while (parent && !['Bones', 'SuperficialMuscles', 'DeepMuscles'].includes(parent.name)) parent = parent.parent;
      object.userData.group = parent?.name || 'Bones';
      object.material = object.material.clone();
      meshes.push(object);
    });
    scene.add(model);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    homeCenter = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    // Fit vertically and horizontally, including narrow phone viewports.
    homeDistance = Math.max(size.y, size.x / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * 1.15;
    camera.near = .005;
    camera.far = homeDistance * 30;
    camera.updateProjectionMatrix();
    controls.minDistance = .12;
    controls.maxDistance = homeDistance * 5;
    resetCamera();
    root.querySelectorAll('[data-group]').forEach((checkbox) => {
      state.groups[checkbox.dataset.group] = checkbox.checked;
    });
    applyVisibility();
    populateList();
    for (const element of [search, list, restore, reset]) element.disabled = false;
    status.hidden = true;
    root.dataset.status = 'ready';
    root.dataset.meshCount = String(meshes.length);
  } catch (error) {
    if (!disposed) {
      status.textContent = '模型加载失败，请刷新重试。';
      root.dataset.status = 'error';
      console.error('Anatomy model load failed:', error);
    }
  }

  root.querySelectorAll('[data-group]').forEach((checkbox) => checkbox.addEventListener('change', () => {
    state.groups[checkbox.dataset.group] = checkbox.checked;
    applyVisibility();
    populateList();
  }));
  search.addEventListener('input', populateList);
  list.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const eye = event.target.closest('[data-eye-id]');
    const name = event.target.closest('[data-select-id]');
    const mesh = meshes.find((mesh) => mesh.userData.id === (eye?.dataset.eyeId || name?.dataset.selectId));
    if (!mesh) return;
    if (eye && mesh.visible) {
      state.hidden.add(mesh.userData.id);
      applyVisibility();
      return;
    }
    state.isolated = null;
    state.hidden.delete(mesh.userData.id);
    state.groups[mesh.userData.group] = true;
    root.querySelector(`[data-group="${mesh.userData.group}"]`).checked = true;
    applyVisibility();
    if (eye) return;
    select(mesh);
    const target = new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3());
    const offset = camera.position.clone().sub(controls.target);
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    controls.update();
    invalidate();
  });
  hide.addEventListener('click', () => {
    if (!selected) return;
    state.hidden.add(selected.userData.id);
    applyVisibility();
  });
  isolate.addEventListener('click', () => {
    if (!selected) return;
    state.isolated = selected.userData.id;
    applyVisibility();
  });
  restore.addEventListener('click', () => {
    state = createState(true);
    root.querySelectorAll('[data-group]').forEach((checkbox) => { checkbox.checked = true; });
    select(null);
    applyVisibility();
    populateList();
  });
  reset.addEventListener('click', resetCamera);
  root.querySelectorAll('[data-drag-mode]').forEach((button) => button.addEventListener('click', () => {
    const pan = button.dataset.dragMode === 'pan';
    controls.mouseButtons.LEFT = pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.touches.ONE = pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    root.querySelectorAll('[data-drag-mode]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    root.querySelector('[data-viewer-help]').textContent = pan ? '拖动上下左右平移 · 滚轮 / 双指缩放' : '拖动旋转 · 切换平移可上下移动 · 滚轮 / 双指缩放';
  }));
  root.querySelectorAll('[data-pan]').forEach((button) => button.addEventListener('click', () => {
    const direction = button.dataset.pan;
    const step = camera.position.distanceTo(controls.target) * .07;
    const axis = new THREE.Vector3();
    camera.updateMatrixWorld();
    const vertical = direction === 'up' || direction === 'down';
    axis.setFromMatrixColumn(camera.matrixWorld, vertical ? 1 : 0);
    axis.multiplyScalar(step * (direction === 'up' || direction === 'right' ? -1 : 1));
    camera.position.add(axis);
    controls.target.add(axis);
    controls.update();
    invalidate();
  }));
  root.querySelector('[data-center]').addEventListener('click', () => {
    const offset = camera.position.clone().sub(controls.target);
    controls.target.copy(homeCenter);
    camera.position.copy(homeCenter).add(offset);
    controls.update();
    invalidate();
  });
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (event) => { pointer = { x: event.clientX, y: event.clientY, id: event.pointerId, moved: false }; });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer && (pointer.id !== event.pointerId || Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 6)) pointer.moved = true;
  });
  canvas.addEventListener('pointercancel', () => { pointer = null; });
  canvas.addEventListener('pointerup', (event) => {
    const origin = pointer;
    pointer = null;
    if (!origin || origin.moved || origin.id !== event.pointerId || !model) return;
    const rect = canvas.getBoundingClientRect();
    mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    raycaster.setFromCamera(mouse, camera);
    const hit = raycaster.intersectObjects(meshes.filter((mesh) => mesh.visible), false)[0];
    select(hit?.object || null);
  });
  function visibilityChanged() { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else invalidate(); }
  document.addEventListener('visibilitychange', visibilityChanged);
  function disposeModel(object) {
    object.traverse((child) => {
      if (child.isMesh) { child.geometry.dispose(); child.material.dispose(); }
    });
  }
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) { resize(); invalidate(); }
  });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    if (model) disposeModel(model);
    renderer.dispose();
    document.removeEventListener('visibilitychange', visibilityChanged);
  }, { once: true });
}
