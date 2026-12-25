// تشغيل مشهد داخل عنصر في الصفحة: الحجم والإضاءة المحيطة وحلقة الرسم والإغلاق.
import { THREE } from './kit.js';

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isNight = () => document.documentElement.dataset.theme === 'dark';

/** غرفة إضاءة صغيرة تعطي الأجهزة انعكاسات واقعية بدون صور. */
function studioLight(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x6f8388);
  const panel = (color, strength, position, size) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength) }));
    mesh.position.set(...position);
    room.add(mesh);
  };
  panel(0xffffff, 5, [0, 9, 0], [9, 0.2, 9]);
  panel(0xffe2c2, 3, [9, 2, 3], [0.2, 7, 7]);
  panel(0xbfe6ff, 2.4, [-9, 2, 3], [0.2, 7, 7]);
  panel(0x233235, 1, [0, -7, 0], [22, 0.2, 22]);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.035);
  generator.dispose();
  return texture;
}

export function mountScene(container, { scene, camera, onFrame, onResize, onTheme, shadows = true }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  let ratio = Math.min(devicePixelRatio, 1.75), visible = true, frame = 0, last = 0, drawn = 0, slow = 0, destroyed = false;
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  scene.environment = studioLight(renderer);
  container.prepend(renderer.domElement);

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    onResize?.(width, height);
    camera.updateProjectionMatrix();
    if (reducedMotion()) draw(performance.now());
  };

  // جهاز ضعيف؟ نخفف الدقة، ثم الظلال، ثم الدقة مرة أخيرة بدل أن يتقطع المشهد.
  // الفواصل الطويلة جدًا سببها تبويب متوقف وليس ضعف الجهاز.
  const adapt = delta => {
    if (delta >= 0.1 || drawn < 90) return;
    slow = delta > 0.034 ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 45) return;
    slow = 0;
    if (ratio > 1) renderer.setPixelRatio(ratio = 1);
    else if (renderer.shadowMap.enabled) {
      renderer.shadowMap.enabled = false;
      scene.traverse(node => { if (node.material) node.material.needsUpdate = true; });
    } else if (ratio > 0.75) renderer.setPixelRatio(ratio = 0.75);
  };

  function draw(now) {
    const delta = Math.min((now - last) / 1000 || 0, 0.1);
    last = now;
    onFrame(now / 1000, delta);
    // الظلال أغلى جزء في الرسم، فنحدّثها مرة كل ثلاثة إطارات
    renderer.shadowMap.needsUpdate = drawn++ % 3 === 0 || reducedMotion();
    renderer.render(scene, camera);
    return delta;
  }
  const loop = now => {
    if (destroyed) return;
    frame = requestAnimationFrame(loop);
    if (visible && !document.hidden) adapt(draw(now));
  };

  const theme = () => { onTheme?.(isNight(), renderer); if (reducedMotion()) draw(performance.now()); };
  const sizeWatcher = new ResizeObserver(resize);
  const viewWatcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
  sizeWatcher.observe(container);
  viewWatcher.observe(container);
  addEventListener('themechange', theme);
  theme();
  resize();
  frame = requestAnimationFrame(loop);

  return {
    renderer,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frame);
      sizeWatcher.disconnect();
      viewWatcher.disconnect();
      removeEventListener('themechange', theme);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
  };
}
