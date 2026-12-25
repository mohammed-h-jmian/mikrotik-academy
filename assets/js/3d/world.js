// عالم الشبكات: لوحة إلكترونية ضخمة عليها عشر محطات، والكاميرا تطير بينها مع التمرير.
import { THREE, COLORS, WIRE_COLORS, add, box, cable, canvasTexture, collectTicks, cylinder, glow, instances, mat, metal } from './kit.js';
import * as device from './devices.js';
import { mountScene, reducedMotion } from './renderer.js';

const STEP = 36, SIDE = 13;
const stationPosition = i => new THREE.Vector3(i % 2 ? -SIDE : SIDE, 0, -i * STEP);

const place = (parent, model, [x, y, z], turn = 0, scale = 1) => {
  model.position.set(x, y, z);
  model.rotation.y = turn;
  model.scale.setScalar(scale);
  parent.add(model);
  return model;
};

/** حزم ملونة تتحرك على مسار محلي داخل المحطة. */
function movingPackets(parent, points, color, count = 3, speed = 0.18) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const packets = Array.from({ length: count }, () => add(parent, box(0.55, 0.38, 0.55), glow(color)));
  const holder = new THREE.Object3D();
  holder.userData.tick = time => packets.forEach((packet, i) => {
    curve.getPointAt((time * speed + i / count) % 1, packet.position);
  });
  holder.userData.tick(0);
  parent.add(holder);
}

/* محتوى كل محطة، بنفس ترتيب المراحل من 0 إلى 9 */
const STATIONS = [
  g => { // أول لقاء مع الشبكة: لابتوب وهاتف وراوتر البيت
    place(g, device.laptop(), [-3.6, 0, 1.5], 0.3, 1.05);
    place(g, device.homeRouter(), [3.6, 0, -2], -0.25, 1);
    place(g, device.phone(), [3.7, 0, 4], -0.3, 0.8);
  },
  g => { // أول راوتر
    place(g, device.router(), [1, 0, -1], -0.25, 1.35);
    place(g, device.laptop(device.drawTerminal), [-5.4, 0, 3.6], 0.6, 0.7);
  },
  g => { // شبكة كاملة: راوتر وثلاثة أجهزة
    place(g, device.router({ cables: false }), [0, 0, -3], 0, 1.1);
    [[-6, 4.6, COLORS.blue], [0, 5.6, COLORS.orange], [6, 4.6, COLORS.green]].forEach(([x, z, color]) => {
      place(g, device.monitor(device.drawBrowser), [x, 0, z], -x * 0.05, 0.78);
      cable(g, [[x * 0.22, 1.2, 0.2], [x * 0.4, 0.3, 1.4], [x * 0.9, 0.16, 2.6], [x, 0.3, z - 0.5]], color, 0.14);
    });
  },
  g => { // سويتش بكوابل ملونة
    place(g, device.switch24({ cables: 8 }), [0, 2.6, -1], 0, 1.05);
    add(g, box(15, 2.7, 5.6), mat(0x14261a), [0, 1.35, -1]);
    place(g, device.switch24({ cables: 0 }), [0, 4.6, -1], 0, 1.05);
  },
  g => { // جدار ناري: الأخضر يعبر والأحمر يرتد
    place(g, device.brickWall(), [0, 0, 0]);
    place(g, device.router({ cables: false }), [0, 0, -5.6], 0, 0.8);
    movingPackets(g, [[0, 1.4, 8], [0, 1.4, 3], [0, 1.4, -3]], 0x3be477, 3);
    movingPackets(g, [[-5, 1.4, 8], [-4.6, 1.5, 1.6], [-7, 2.6, 5], [-8.5, 0.4, 7.5]], 0xff4530, 3, 0.22);
    movingPackets(g, [[5, 2.4, 8], [4.8, 2.6, 1.6], [6.8, 3.2, 4.6], [8.6, 0.4, 7]], 0xff4530, 3, 0.19);
  },
  g => { // ثلاثة راوترات وطريقان
    const points = [[-5.6, 0, 3.5], [5.6, 0, 3.5], [0, 0, -5]];
    points.forEach((p, i) => place(g, device.router({ cables: false, name: 'R' + (i + 1) }), p, 0, 0.72));
    const link = (a, b, color) => cable(g, [[a[0], 1.8, a[2]], [(a[0] + b[0]) / 2, 3.6, (a[2] + b[2]) / 2], [b[0], 1.8, b[2]]], color, 0.13);
    link(points[0], points[1], COLORS.orange);
    link(points[0], points[2], COLORS.blue);
    link(points[2], points[1], COLORS.blue);
    movingPackets(g, [[-5.6, 1.9, 3.5], [0, 3.8, 3.5], [5.6, 1.9, 3.5]], 0xffa726, 2);
    movingPackets(g, [[-5.6, 1.9, 3.5], [-2.8, 3.7, -0.7], [0, 1.9, -5], [2.8, 3.7, -0.7], [5.6, 1.9, 3.5]], 0x4cc3ff, 3, 0.12);
  },
  g => { // حي سكني مربوط بخزانة المزود
    place(g, device.rack(), [0, 0, -5], 0, 0.72);
    [[-7, -1], [-5.4, 4.2], [0, 6], [5.4, 4.2], [7, -1]].forEach(([x, z], i) => {
      place(g, device.house([0xe9dcc6, 0xdfe6e4, 0xe6cfc0][i % 3], [0xb55a3a, 0x3f6f78, 0x8a5a3b][i % 3]), [x, 0, z], -x * 0.06, 0.95);
      cable(g, [[0, 0.3, -2.8], [x * 0.35, 0.18, 0.2], [x * 0.8, 0.18, z * 0.6 - 1], [x, 0.4, z - 1.2]], WIRE_COLORS[i % 4], 0.12);
    });
  },
  g => { // برج وطبق يرسلان إلى برج بعيد
    place(g, device.tower({ height: 15 }), [-3.6, 0, -2], 1.25);
    place(g, device.tower({ height: 10, sectors: false, animated: false }), [20, 0, -9], -1.85, 0.9);
    place(g, device.liteBeam(), [4.4, 0, 2.6], -0.45, 0.9);
    place(g, device.accessPoint(), [-5, 0, 5.6], 0.3, 0.62);
  },
  g => { // مركز البيانات وغرفة المراقبة
    [-7.2, 0, 7.2].forEach(x => place(g, device.rack(), [x, 0, -4], 0, 0.8));
    add(g, box(12, 0.3, 3), mat(0x9c6b45), [0, 2, 4.4]);
    [-5.4, 5.4].forEach(x => add(g, box(0.4, 2, 2.6), metal(), [x, 1, 4.4]));
    place(g, device.monitor(device.drawChart), [-2.7, 2.1, 4], 0.18, 0.75);
    place(g, device.monitor(device.drawTerminal), [2.7, 2.1, 4], -0.18, 0.75);
  },
  g => { // شبكة مزود: نواة من ثلاثة راوترات، وملصقات MPLS تدور بينها، وبث ينزل إلى الشاشات
    const core = [[-6, 1.2], [0, -4.6], [6, 1.2]].map(([x, z]) => [x, 0, z]);
    core.forEach((p, i) => place(g, device.router({ cables: false, name: ['PE1', 'P', 'PE2'][i] }), p, 0, 0.72));
    place(g, device.tower({ height: 12, animated: false }), [-7.4, 0, -6], 0.7, 0.8);
    place(g, device.rack(), [7.2, 0, -5.6], -0.2, 0.62);
    cable(g, [[-6, 1.8, 1.2], [-3, 3.4, -1.7], [0, 1.8, -4.6]], COLORS.orange, 0.14);
    cable(g, [[0, 1.8, -4.6], [3, 3.4, -1.7], [6, 1.8, 1.2]], COLORS.orange, 0.14);
    movingPackets(g, [[-6, 1.9, 1.2], [-3, 3.6, -1.7], [0, 1.9, -4.6], [3, 3.6, -1.7], [6, 1.9, 1.2]], 0xffb000, 5, 0.12);
    [-4, 0, 4].forEach(x => {
      place(g, device.monitor(device.drawChart), [x, 0, 6.4], -x * 0.05, 0.62);
      movingPackets(g, [[0, 2, -4], [x * 0.5, 2.6, 0.6], [x, 1, 5.6]], 0x39ff14, 2, 0.2);
    });
  }
];

/** لوحة إلكترونية: background للسطح، وtraces للخطوط، وpads لنقاط اللحام. */
function circuitTexture({ background, traces, pads }) {
  const texture = canvasTexture(1024, 1024, (ctx, size) => {
    ctx.fillStyle = background; ctx.fillRect(0, 0, size, size);
    ctx.lineCap = 'round';
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) {
      let x = Math.round(random() * 32) * 32, y = Math.round(random() * 32) * 32;
      ctx.strokeStyle = traces[i % 5 ? 0 : 1]; ctx.lineWidth = i % 5 ? 4 : 8;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        const length = Math.round(1 + random() * 4) * 32, turn = Math.floor(random() * 4);
        x += [length, 0, length, -length][turn]; y += [0, length, length, length][turn];
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = pads; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      ctx.fillStyle = background; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 14);
  return texture;
}

/** ناطحات سحاب تجري عليها رموز، على جانبي الطريق. */
function buildCity(scene) {
  const windows = canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    ctx.font = '700 13px Consolas, monospace';
    for (let column = 0; column < 9; column++) {
      const head = (column * 89) % h, length = 90 + (column * 37) % 110;
      for (let y = 0; y < h; y += 16) {
        const tail = (head - y + h) % h;
        if (tail > length) continue;
        ctx.fillStyle = tail < 16 ? '#e4ffdc' : `rgba(57, 255, 20, ${1 - tail / length})`;
        ctx.fillText('01<>{}/$#'[(column * 5 + y) % 9], 4 + column * 14, y + 13);
      }
    }
  });
  windows.wrapT = THREE.RepeatWrapping;
  const material = new THREE.MeshLambertMaterial({ color: 0x3c5a40, emissive: 0xffffff, emissiveMap: windows, emissiveIntensity: 0.5 });
  const count = 164, city = new THREE.InstancedMesh(box(1, 1, 1), material, count), dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, wave = Math.abs(Math.sin(i * 12.9898));
    dummy.position.set(side * (40 + (i * 7.7 % 46)), 0, 26 - (i / count) * (STATIONS.length * STEP + 55));
    dummy.scale.set(5 + wave * 5, 9 + Math.abs(Math.sin(i * 4.1)) * 30, 5 + wave * 4);
    dummy.position.y = dummy.scale.y / 2;
    dummy.updateMatrix();
    city.setMatrixAt(i, dummy.matrix);
  }
  city.computeBoundingSphere();
  city.userData.tick = time => { windows.offset.y = time * 0.05 % 1; };
  scene.add(city);
  return material;
}

function buildRoad(scene) {
  const points = [new THREE.Vector3(0, 0.25, 34), ...STATIONS.map((_, i) => stationPosition(i).setY(0.25)), new THREE.Vector3(0, 0.25, -STATIONS.length * STEP - 30)];
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.6);
  WIRE_COLORS.forEach((color, i) => {
    const offset = (i - 1.5) * 0.95;
    const lane = new THREE.CatmullRomCurve3(points.map(p => p.clone().add(new THREE.Vector3(offset, 0, 0))), false, 'catmullrom', 0.6);
    add(scene, new THREE.TubeGeometry(lane, 320, 0.36, 8), mat(color, { roughness: 0.42 })).castShadow = false;
  });
  const samples = curve.getSpacedPoints(900), count = 54;
  const packets = instances(scene, box(1, 0.7, 1), glow(0xc8ffb8, 1.3), Array.from({ length: count }, () => [0, 0, 0]));
  packets.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  packets.userData.tick = time => {
    for (let i = 0; i < count; i++) {
      const index = Math.floor(((time * 0.018 + i / count) % 1) * 900), p = samples[index];
      packets.setMatrixAt(i, matrix.makeTranslation(p.x + ((i % 4) - 1.5) * 0.95, 1, p.z));
    }
    packets.instanceMatrix.needsUpdate = true;
  };
}

/** كرة العقد من موقع M.H.Jmian، معلقة في الأفق. */
function buildGlobe(scene) {
  const globe = new THREE.Group(), shape = new THREE.IcosahedronGeometry(36, 2), points = shape.attributes.position;
  for (let i = 0; i < points.count; i++) {
    // إزاحة ثابتة حسب المكان، فتبقى الأوجه المتجاورة ملتصقة
    const [x, y, z] = [points.getX(i), points.getY(i), points.getZ(i)], shift = Math.sin(x * 1.7 + y * 2.3) * 2.2;
    points.setXYZ(i, x + shift, y + Math.sin(z * 1.9 + x) * 2.2, z - shift);
  }
  const style = { color: 0x39ff14, transparent: true, fog: false, depthWrite: false };
  const lines = new THREE.LineSegments(new THREE.WireframeGeometry(shape), new THREE.LineBasicMaterial(style));
  const nodes = new THREE.Points(shape, new THREE.PointsMaterial({ ...style, size: 1.3 }));
  globe.add(lines, nodes);
  globe.userData.tick = time => { globe.rotation.set(0.25, time * 0.05, 0); };
  globe.userData.setTheme = night => {
    lines.material.opacity = night ? 0.3 : 0.4;
    [lines, nodes].forEach(part => part.material.color.set(night ? 0x39ff14 : 0x2f8a2a));
  };
  scene.add(globe);
  return globe;
}

function sign(text) {
  const map = canvasTexture(768, 176, (ctx, w, h) => {
    ctx.fillStyle = '#030805'; ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(6, 6, w - 12, h - 12, 26); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#39ff14'; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 74px Changa, "Segoe UI", Tahoma, sans-serif'; ctx.fillText(text, w / 2, h / 2 + 4, w - 60);
  });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, fog: false }));
}

const SKY = {
  day: { top: '#8cc78a', bottom: '#e6f3e1', board: { background: '#a9d3a2', traces: ['#8fbf88', '#6aa863'], pads: '#d9a63a' }, hemi: 1.5, sun: 2.6, sunColor: 0xfff0d8, env: 0.55, city: 0.35, lamp: 0 },
  night: { top: '#010302', bottom: '#082410', board: { background: '#051208', traces: ['#0f3d15', '#1f7a22'], pads: '#ffb000' }, hemi: 0.5, sun: 0.9, sunColor: 0xd6ffd0, env: 0.26, city: 1.1, lamp: 240 }
};

export function createWorld(container, { titles, status, getProgress, onSelect }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.5, 420);
  scene.fog = new THREE.Fog(0xffffff, 60, 250);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x2c4a4c, 1), sun = new THREE.DirectionalLight(0xffffff, 2), lamp = new THREE.PointLight(0xffd9a8, 0, 60, 1.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.14;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, far: 120 });
  scene.add(hemi, sun, sun.target, lamp);

  const ground = add(scene, new THREE.PlaneGeometry(420, 700), new THREE.MeshLambertMaterial({ map: circuitTexture(SKY.night.board) }), [0, 0, -200], [-Math.PI / 2, 0, 0]);
  ground.castShadow = false;
  const cityMaterial = buildCity(scene), globe = buildGlobe(scene);
  buildRoad(scene);

  const ringColor = { done: 0x39ff14, current: 0xffb000, later: 0x2f7a2c };
  const stations = STATIONS.map((build, i) => {
    const g = new THREE.Group();
    g.position.copy(stationPosition(i));
    g.userData.station = i;
    add(g, cylinder(11, 11.6, 0.7, 48), mat(0x0b1f10, { roughness: 0.7 }), [0, 0.35, 0]);
    add(g, new THREE.TorusGeometry(10.9, 0.16, 8, 72), glow(ringColor[status[i]], 1.3), [0, 0.72, 0], [Math.PI / 2, 0, 0]);
    const content = new THREE.Group();
    content.position.y = 0.7;
    build(content);
    g.add(content);
    scene.add(g);
    return g;
  });
  const signs = titles.map((title, i) => {
    const s = sign(title);
    s.position.copy(stationPosition(i)).setY(i === 7 ? 23 : 15.5);
    s.scale.set(17, 3.9, 1);
    scene.add(s);
    return s;
  });

  /* مسار الكاميرا: نظرة عامة، ثم وقفة أمام كل محطة */
  const stops = [{ eye: new THREE.Vector3(12, 27, 54), look: new THREE.Vector3(9, 2, -30) }, ...stations.map((g, i) => ({
    eye: g.position.clone().add(new THREE.Vector3(i % 2 || i === 8 ? 5 : -5, i === 7 ? 9 : 8.5, i === 7 ? 34 : 27)),
    look: g.position.clone().add(new THREE.Vector3(0, i === 7 ? 7 : i === 6 || i === 8 ? 4.6 : 2.8, 0))
  }))];
  const eye = stops[0].eye.clone(), look = stops[0].look.clone(), wantedEye = new THREE.Vector3(), wantedLook = new THREE.Vector3();
  const pointer = new THREE.Vector2(), ray = new THREE.Raycaster();
  let current = -1, pointerMoved = false;
  const ticks = collectTicks(scene);

  const aim = progress => {
    const i = Math.min(Math.floor(progress), stops.length - 2), t = THREE.MathUtils.smoothstep(progress - i, 0.18, 0.82);
    wantedEye.lerpVectors(stops[i].eye, stops[i + 1].eye, t);
    wantedEye.y += Math.sin(t * Math.PI) * 7;
    wantedLook.lerpVectors(stops[i].look, stops[i + 1].look, t);
  };
  const pick = () => {
    ray.setFromCamera(pointer, camera);
    let node = ray.intersectObjects(stations, true)[0]?.object;
    while (node && node.userData.station === undefined) node = node.parent;
    return node?.userData.station;
  };

  const view = mountScene(container, {
    scene, camera,
    onResize(width, height) {
      // نزيح المشهد بعيدًا عن بطاقة النص: يسارًا على الشاشة الواسعة، وأعلى على الجوال
      const wide = width > 820;
      camera.fov = wide ? 42 : 56;
      camera.setViewOffset(width, height, wide ? width * 0.17 : 0, wide ? 0 : height * 0.2, width, height);
    },
    onTheme(night) {
      const sky = night ? SKY.night : SKY.day;
      scene.background = canvasTexture(8, 256, (ctx, w, h) => {
        const gradient = ctx.createLinearGradient(0, 0, 0, h);
        gradient.addColorStop(0, sky.top); gradient.addColorStop(0.62, sky.bottom); gradient.addColorStop(1, sky.bottom);
        ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
      });
      scene.fog.color.set(sky.bottom);
      scene.environmentIntensity = sky.env;
      ground.material.map.dispose();
      ground.material.map = circuitTexture(sky.board);
      globe.userData.setTheme(night);
      hemi.intensity = sky.hemi;
      sun.intensity = sky.sun;
      sun.color.set(sky.sunColor);
      lamp.intensity = sky.lamp;
      cityMaterial.emissiveIntensity = sky.city;
    },
    onFrame(time, delta) {
      const progress = getProgress(), still = reducedMotion();
      aim(progress);
      const ease = still || !delta ? 1 : 1 - Math.exp(-delta * 5);
      eye.lerp(wantedEye, ease);
      look.lerp(wantedLook, ease);
      camera.position.set(eye.x + (still ? 0 : pointer.x * 1.4), eye.y - (still ? 0 : pointer.y * 0.8), eye.z);
      camera.lookAt(look);
      globe.position.set(look.x * 0.4 - 8, 34, look.z - 150);
      sun.position.set(look.x + 22, 42, look.z + 26);
      sun.target.position.copy(look);
      const nearest = Math.round(progress);
      if (nearest !== current) {
        current = nearest;
        const focus = stationPosition(Math.max(0, nearest - 1));
        lamp.position.set(focus.x, 14, focus.z + 9);
      }
      signs.forEach((s, i) => { s.material.opacity = THREE.MathUtils.clamp(1 - progress * 1.8, 0, 1); s.visible = i < 2 && s.material.opacity > 0.02; });
      if (!still) ticks.forEach(tick => tick(time));
      if (pointerMoved) { pointerMoved = false; container.style.cursor = pick() === undefined ? '' : 'pointer'; }
    }
  });

  const track = event => {
    const rect = container.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    pointerMoved = event.pointerType === 'mouse';
  };
  const select = event => {
    if (event.target !== view.renderer.domElement) return;
    track(event);
    const station = pick();
    if (station !== undefined) onSelect(station);
  };
  const redraw = () => reducedMotion() && view.renderer.render(scene, camera);
  container.addEventListener('pointermove', track);
  container.addEventListener('click', select);
  addEventListener('scroll', redraw, { passive: true });

  return () => {
    container.removeEventListener('pointermove', track);
    container.removeEventListener('click', select);
    removeEventListener('scroll', redraw);
    view.destroy();
  };
}
