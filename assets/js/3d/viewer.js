// عارض جهاز واحد: يدور وحده، وتستطيع تدويره بالسحب أو بالأسهم.
import { THREE, collectTicks } from './kit.js';
import * as models from './devices.js';
import { mountScene, reducedMotion } from './renderer.js';

/** حجم الجهاز نفسه بدون حلقات الموجات. */
function solidBounds(object) {
  const bounds = new THREE.Box3();
  object.updateMatrixWorld(true);
  object.traverse(node => {
    if (node.isMesh && !node.material.isMeshBasicMaterial) bounds.union(new THREE.Box3().setFromObject(node));
  });
  return bounds;
}

export function createViewer(container, { model, turn = -0.65, tilt = 0.36, spots = [], onSpot }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.5, 300);
  const pivot = new THREE.Group(), object = models[model]();
  const sun = new THREE.DirectionalLight(0xfff3e0, 2.2), hemi = new THREE.HemisphereLight(0xffffff, 0x35575b, 1.1);
  sun.position.set(9, 18, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 18, bottom: -10, far: 60 });

  // نقيس الجهاز ونضعه في المنتصف مهما كان حجمه
  const bounds = solidBounds(object), center = bounds.getCenter(new THREE.Vector3());
  const radius = Math.min(bounds.getSize(new THREE.Vector3()).length() / 2, 13);
  object.position.set(-center.x, 0, -center.z);
  pivot.add(object);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(pivot, floor, sun, hemi);

  const ticks = collectTicks(object), point = new THREE.Vector3();
  let yaw = turn, pitch = tilt, dragging = null, idle = !reducedMotion(), distance = 30;
  const buttons = spots.map(({ name, at }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spot';
    button.textContent = i + 1;
    button.setAttribute('aria-label', name);
    button.onclick = () => { idle = false; onSpot?.(i); };
    container.append(button);
    return { button, at: new THREE.Vector3(...at) };
  });

  const view = mountScene(container, {
    scene, camera,
    onResize(width, height) {
      const fit = Math.tan(camera.fov * Math.PI / 360) * Math.min(1, width / height);
      distance = radius / fit * 0.9;
    },
    onTheme(night) {
      scene.environmentIntensity = night ? 0.45 : 0.7;
      hemi.intensity = night ? 0.7 : 1.1;
    },
    onFrame(time, delta) {
      if (idle) yaw = turn + Math.sin(time * 0.35) * 0.35;
      pivot.rotation.y = yaw;
      camera.position.set(0, center.y + Math.sin(pitch) * distance, Math.cos(pitch) * distance);
      camera.lookAt(0, center.y, 0);
      if (!reducedMotion()) ticks.forEach(tick => tick(time));
      camera.updateMatrixWorld();
      pivot.updateMatrixWorld();
      buttons.forEach(({ button, at }) => {
        point.copy(at).applyMatrix4(object.matrixWorld).project(camera);
        button.style.transform = `translate(-50%, -50%) translate(${(point.x + 1) / 2 * container.clientWidth}px, ${(1 - point.y) / 2 * container.clientHeight}px)`;
      });
    }
  });

  const redraw = () => reducedMotion() && dispatchEvent(new Event('themechange'));
  const rotate = (dx, dy = 0) => {
    idle = false;
    yaw += dx;
    pitch = THREE.MathUtils.clamp(pitch + dy, 0.05, 1.25);
    redraw();
  };
  const canvas = view.renderer.domElement;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', e => { dragging = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    rotate((e.clientX - dragging[0]) * 0.009, (e.clientY - dragging[1]) * 0.006);
    dragging = [e.clientX, e.clientY];
  });
  ['pointerup', 'pointercancel'].forEach(name => canvas.addEventListener(name, () => { dragging = null; }));
  const keys = e => {
    const step = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.12], ArrowDown: [0, -0.12] }[e.key];
    if (step && e.target === container) { e.preventDefault(); rotate(...step); }
  };
  container.addEventListener('keydown', keys);

  return () => {
    container.removeEventListener('keydown', keys);
    buttons.forEach(({ button }) => button.remove());
    view.destroy();
  };
}
